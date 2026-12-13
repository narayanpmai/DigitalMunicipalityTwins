import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  Layers,
  Users,
  Building2,
  FileCheck2,
  AlertTriangle,
  Waves,
  Video,
  PhoneCall,
  MapPin,
  Sparkles,
  ArrowRight,
  CreditCard,
  Phone,
  Megaphone,
  ChevronLeft,
  ChevronRight,
  Database,
  BookOpen,
  UserCheck,
  Compass,
  LayoutDashboard,
} from 'lucide-react';
import { municipalityApi, type SensorItem } from '../../api/municipality';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { isPanchpokhariTenant } from '../../api/client';
import type { HeroSlide, HeroSliderConfig } from '../../types/tenant';
import { api } from '../../api/client';
import { toNepaliDigits } from '../../utils/nepaliDigits';
import { isVacancyOpen } from '../../utils/nepaliCalendar';
import { PublicModulesDirectory } from '../../components/home/PublicModulesDirectory';

const LazyGisMapPage = React.lazy(() => import('../../features/gis/GisMapPage'));
const LazyDashboardOverview = React.lazy(() => import('../../features/dashboard/DashboardOverview'));

const GOV = {
  navy: '#2460B9',
  navyDark: '#19478C',
  crimson: '#DC143C',
  bg: '#f4f7fb',
  card: '#ffffff',
  border: '#dbe4f0',
  text: '#0f172a',
  muted: '#475569',
};

function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] || '') + (parts[parts.length - 1][0] || '');
  return (name || 'ने').slice(0, 2);
}

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { settings, tenantId } = useTenant();
  const [searchQuery, setSearchQuery] = useState('');
  const [noticeTab, setNoticeTab] = useState<'notices' | 'procurement' | 'vacancies' | 'projects' | 'badapatra' | 'tourism' | null>(null);
  const [showCommandDashboard, setShowCommandDashboard] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);

  const activeSlides = useMemo<HeroSlide[]>(() => {
    try {
      if (!settings?.hero_slides) return [];
      const parsed = JSON.parse(String(settings.hero_slides));
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((s: any) => s && s.isActive !== false && typeof s.imageUrl === 'string' && s.imageUrl.trim())
        .sort((a: any, b: any) => (Number(a.order) || 0) - (Number(b.order) || 0));
    } catch {
      return [];
    }
  }, [settings?.hero_slides]);

  const sliderConfig = useMemo<HeroSliderConfig>(() => {
    try {
      const parsed = settings?.hero_slider_config ? JSON.parse(String(settings.hero_slider_config)) : null;
      if (parsed && typeof parsed === 'object') {
        return {
          autoplaySeconds: Math.max(2, Number(parsed.autoplaySeconds) || 5),
          overlayMode: (['dark', 'balanced', 'light'].includes(parsed.overlayMode) ? parsed.overlayMode : 'balanced') as HeroSliderConfig['overlayMode'],
          showCaptions: parsed.showCaptions !== false,
          showArrows: parsed.showArrows !== false,
        };
      }
    } catch {
      // ignore
    }
    return { autoplaySeconds: 5, overlayMode: 'balanced', showCaptions: true, showArrows: true };
  }, [settings?.hero_slider_config]);

  useEffect(() => {
    setSlideIndex(0);
  }, [activeSlides.length]);

  useEffect(() => {
    if (activeSlides.length <= 1 || sliderPaused) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % activeSlides.length);
    }, sliderConfig.autoplaySeconds * 1000);
    return () => window.clearInterval(timer);
  }, [activeSlides.length, sliderPaused, sliderConfig.autoplaySeconds]);

  const safeSlideIndex = activeSlides.length > 0 ? slideIndex % activeSlides.length : 0;
  const currentSlide = activeSlides[safeSlideIndex] || null;

  const isRamechhap = tenantId === 'ramechhap' || (settings?.palika_name || '').includes('रामेछाप');
  const isPanchpokhari = isPanchpokhariTenant(tenantId) && !isRamechhap;
  const palikaName = settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');

  // Dynamic public datasets
  const { data: demoSummary } = useQuery<any>({
    queryKey: ['home-demographics-summary', tenantId],
    queryFn: () => api.get('/demographics/summary').then((r: any) => r?.population ? r : r?.data || r),
    staleTime: 5 * 60 * 1000,
  });

  const { data: wardsData = [] } = useQuery<any[]>({
    queryKey: ['home-wards-db', tenantId],
    queryFn: () => municipalityApi.getWards().catch(() => []),
    staleTime: 5 * 60 * 1000,
  });

  const { data: wardBoundariesGeo } = useQuery<any>({
    queryKey: ['home-ward-boundaries', tenantId],
    queryFn: () => api.get('/demographics/ward-boundaries').then((r: any) => r?.features ? r : r?.data || r),
    staleTime: 10 * 60 * 1000,
  });

  const { data: representatives = [] } = useQuery<any[]>({
    queryKey: ['home-representatives', tenantId],
    queryFn: () => api.get('/representatives').then((r: any) => Array.isArray(r) ? r : r?.data || r?.items || []).catch(() => []),
    staleTime: 5 * 60 * 1000,
  });

  const { data: employees = [] } = useQuery<any[]>({
    queryKey: ['home-employees', tenantId],
    queryFn: () => api.get('/employees').then((r: any) => Array.isArray(r) ? r : r?.data || r?.items || []).catch(() => []),
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });

  const { data: homeProfile } = useQuery<any>({
    queryKey: ['municipality-profile', tenantId],
    queryFn: () => municipalityApi.getProfile().catch(() => null),
    staleTime: 5 * 60 * 1000,
  });

  const { data: procurements = [] } = useQuery<any[]>({
    queryKey: ['home-procurement', tenantId],
    queryFn: () => api.get('/procurement').then((r: any) => Array.isArray(r) ? r : r?.data || r?.items || []).catch(() => []),
    staleTime: 3 * 60 * 1000,
  });

  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['home-projects', tenantId],
    queryFn: () => api.get('/projects').then((r: any) => Array.isArray(r) ? r : r?.items || r?.data || []).catch(() => []),
    staleTime: 3 * 60 * 1000,
  });

  const { data: destinations = [] } = useQuery<any[]>({
    queryKey: ['home-destinations', tenantId],
    queryFn: () => api.get('/tourism/destinations').then((r: any) => Array.isArray(r) ? r : r?.data || r?.items || []).catch(() => []),
    staleTime: 5 * 60 * 1000,
  });

  const { data: badapatraSummary } = useQuery<any>({
    queryKey: ['home-badapatra', tenantId],
    queryFn: () => api.get('/badapatra/summary').then((r: any) => r?.stats ? r : r?.data || r).catch(() => null),
    staleTime: 5 * 60 * 1000,
  });

  const { data: vacancies = [] } = useQuery<any[]>({
    queryKey: ['home-vacancies', tenantId],
    queryFn: () =>
      api
        .get('/recruitment/vacancies')
        .then((r: any) => {
          const list = Array.isArray(r) ? r : r?.data || r?.items || [];
          return list.filter(isVacancyOpen);
        })
        .catch(() => []),
    staleTime: 3 * 60 * 1000,
  });

  const { data: publicNotices = [] } = useQuery<any[]>({
    queryKey: ['home-public-notices', tenantId],
    queryFn: () =>
      api
        .get('/public-notices/public', { params: { limit: 12 } })
        .then((r: any) => (Array.isArray(r) ? r : r?.items || []))
        .catch(() => []),
    staleTime: 2 * 60 * 1000,
  });

  // Automatically display a populated tab by default when procurement notices are empty
  const activeNoticeTab: 'notices' | 'procurement' | 'vacancies' | 'projects' | 'badapatra' | 'tourism' =
    noticeTab ??
    (publicNotices.length > 0
      ? 'notices'
      : procurements.length > 0
        ? 'procurement'
        : projects.length > 0
          ? 'projects'
          : vacancies.length > 0
            ? 'vacancies'
            : 'badapatra');

  const { data: sensors = [] } = useQuery<SensorItem[]>({
    queryKey: ['home-sensors', tenantId],
    queryFn: () => municipalityApi.getSensors().catch(() => []),
    refetchInterval: 15000,
  });

  // Extract population metrics dynamically
  const validGeoWardsCount = useMemo(() => {
    const feats = wardBoundariesGeo?.features;
    if (!Array.isArray(feats)) return 0;
    return feats.filter((f: any) => {
      const n = Number(f?.properties?.ward_no ?? f?.properties?.ward_number ?? f?.properties?.WARD ?? 0);
      return Number.isInteger(n) && n > 0;
    }).length;
  }, [wardBoundariesGeo]);
  const totalWards = Number((Array.isArray(wardsData) && wardsData.length > 0 ? wardsData.length : 0) || demoSummary?.population?.wards || validGeoWardsCount || settings?.total_wards || (isRamechhap ? 9 : 8));
  const totalPop = Number(demoSummary?.population?.total || 0);
  const totalHouseholds = Number(demoSummary?.population?.households || 0);
  const areaSqKm = Number(demoSummary?.population?.areaSqKm || 0);
  const literacyRate = Number(demoSummary?.literacy?.totalRate || 0);

  // Extract key elected officials & top civil servants
  const leadershipCards = useMemo(() => {
    const cards: { name: string; role: string; phone?: string; photo?: string; accent: string }[] = [];
    const reps = Array.isArray(representatives) ? representatives : [];
    const emps = Array.isArray(employees) ? employees : [];
    const profileLeaders: any[] = Array.isArray(homeProfile?.leaders) ? homeProfile.leaders : [];
    const savedCao = (homeProfile as any)?.leadership?.chiefOfficer || profileLeaders[2];
    const savedSpokes = (homeProfile as any)?.leadership?.spokesperson || profileLeaders[3];

    const mayor = reps.find((r) => {
      const d = (r.designation || '').toLowerCase();
      return (d.includes('प्रमुख') || d.includes('अध्यक्ष') || d.includes('mayor')) && !d.includes('उप') && !d.includes('वडा');
    });
    const deputy = reps.find((r) => {
      const d = (r.designation || '').toLowerCase();
      return (d.includes('उप-प्रमुख') || d.includes('उपप्रमुख') || d.includes('उपाध्यक्ष') || d.includes('deputy')) && !d.includes('वडा');
    });
    const cao = emps.find((e) => {
      const d = (e.designation || '').toLowerCase();
      return d.includes('प्रमुख प्रशासकीय') || d.includes('cao');
    });
    const caoName = (cao ? (cao.fullName || cao.name) : '') || savedCao?.name || '';
    const infoOfficer = emps.find((e) => {
      const n = e.fullName || e.name;
      if (cao && (e === cao || n === caoName)) return false;
      const d = (e.designation || '').toLowerCase();
      return d.includes('सूचना') || d.includes('प्रवक्ता');
    }) || reps.find((r) => {
      const d = (r.designation || '').toLowerCase();
      return d.includes('प्रवक्ता');
    }) || emps.find((e) => {
      const n = e.fullName || e.name;
      return !cao || (e !== cao && n !== caoName);
    });

    if (mayor) {
      cards.push({ name: mayor.name, role: mayor.designation, phone: mayor.phone, photo: mayor.photoUrl || profileLeaders[0]?.photoUrl, accent: GOV.crimson });
    } else if (profileLeaders[0]?.name) {
      cards.push({ name: profileLeaders[0].name, role: profileLeaders[0].role || 'अध्यक्ष', phone: profileLeaders[0].phone, photo: profileLeaders[0].photoUrl, accent: GOV.crimson });
    }
    if (deputy) {
      cards.push({ name: deputy.name, role: deputy.designation, phone: deputy.phone, photo: deputy.photoUrl || profileLeaders[1]?.photoUrl, accent: GOV.navy });
    } else if (profileLeaders[1]?.name) {
      cards.push({ name: profileLeaders[1].name, role: profileLeaders[1].role || 'उपाध्यक्ष', phone: profileLeaders[1].phone, photo: profileLeaders[1].photoUrl, accent: GOV.navy });
    }
    if (caoName) {
      cards.push({
        name: caoName,
        role: cao?.designation || savedCao?.designation || savedCao?.role || 'प्रमुख प्रशासकीय अधिकृत',
        phone: cao?.contactPhone || cao?.phone || savedCao?.phone,
        photo: cao?.photoUrl || savedCao?.photoUrl,
        accent: '#047857',
      });
    }
    const spokesName = (infoOfficer ? (infoOfficer.fullName || infoOfficer.name) : '') || savedSpokes?.name || '';
    const matchedSpokesRep = spokesName ? reps.find((r) => r.name?.trim() === spokesName.trim()) : null;
    if (spokesName && !cards.some((c) => c.name === spokesName)) {
      cards.push({
        name: spokesName,
        role: infoOfficer?.designation || savedSpokes?.designation || savedSpokes?.role || 'सूचना अधिकारी / प्रवक्ता',
        phone: infoOfficer?.contactPhone || infoOfficer?.phone || savedSpokes?.phone,
        photo: infoOfficer?.photoUrl || matchedSpokesRep?.photoUrl || savedSpokes?.photoUrl,
        accent: '#0284c7',
      });
    }

    // Fallback to top reps/employees if designated roles weren't matched explicitly
    if (cards.length < 4) {
      for (const r of reps) {
        if (cards.length >= 4) break;
        if (!cards.some((c) => c.name === r.name)) {
          cards.push({ name: r.name, role: r.designation || 'जनप्रतिनिधि', phone: r.phone, photo: r.photoUrl, accent: GOV.navy });
        }
      }
    }
    return cards.slice(0, 4);
  }, [representatives, employees, homeProfile]);

  const wardList = useMemo(() => {
    const cleanWards = (items: { wardNo: number; name: string; chairperson: string; phone: string; population: number }[]) => {
      const seen = new Set<number>();
      return items
        .filter((item) => {
          if (!Number.isInteger(item.wardNo) || item.wardNo <= 0 || seen.has(item.wardNo)) return false;
          seen.add(item.wardNo);
          return true;
        })
        .sort((a, b) => a.wardNo - b.wardNo);
    };

    if (Array.isArray(wardsData) && wardsData.length > 0) {
      const dbList = cleanWards(
        wardsData.map((w: any) => {
          const wardNo = Number(w?.wardNo ?? w?.wardNumber ?? w?.ward_no ?? w?.ward_number ?? 0);
          return {
            wardNo,
            name: w?.name || `वडा नं. ${toNepaliDigits(wardNo)}`,
            chairperson: w?.wardChairName || w?.chairperson || '',
            phone: w?.phone || '',
            population: Number(w?.totalPopulation || w?.population || 0),
          };
        })
      );
      if (dbList.length > 0) return dbList;
    }

    const feats = wardBoundariesGeo?.features;
    if (Array.isArray(feats) && feats.length > 0) {
      const geoList = cleanWards(
        feats.map((f: any) => {
          const p = f?.properties || {};
          const wardNo = Number(p.ward_no ?? p.ward_number ?? p.WARD ?? 0);
          return {
            wardNo,
            name: p.ward_name || p.name || `वडा नं. ${toNepaliDigits(wardNo)}`,
            chairperson: p.chairperson || p.ward_chair_name || '',
            phone: p.phone || '',
            population: Number(p.population || 0),
          };
        })
      );
      if (geoList.length > 0) return geoList;
    }

    return Array.from({ length: totalWards }, (_, i) => ({
      wardNo: i + 1,
      name: `वडा नं. ${toNepaliDigits(i + 1)}`,
      chairperson: '',
      phone: '',
      population: 0,
    }));
  }, [wardsData, wardBoundariesGeo, totalWards]);

  // Breaking news items built strictly from active tenant DB data
  const tickerItems = useMemo(() => {
    const list: { label: string; to: string; tag: string }[] = [];
    publicNotices
      .filter((n: any) => n.isBreakingTicker || n.isPinned)
      .slice(0, 4)
      .forEach((n: any) => {
        const tagMap: Record<string, string> = {
          service_delivery: 'सेवा प्रवाह',
          notice: 'सूचना',
          recruitment: 'पदपूर्ति',
          procurement: 'खरिद/बोलपत्र',
          training: 'तालिम',
          news: 'समाचार',
          press_release: 'विज्ञप्ति',
          activity: 'गतिविधि',
          event: 'कार्यक्रम',
          emergency: 'सतर्कता',
        };
        list.push({
          label: `${n.title}${n.publishedDateBs ? ` (${n.publishedDateBs})` : ''}`,
          to: n.actionUrl || '/notices',
          tag: tagMap[n.category] || 'सूचना',
        });
      });
    vacancies.slice(0, 2).forEach((v: any) => {
      list.push({
        label: `अनलाइन दरखास्त खुला: ${v.title || 'पदपूर्ति विज्ञापन'}${v.vacancyNo ? ` (वि.नं. ${v.vacancyNo})` : ''} — यहाँबाट आवेदन दिनुहोस्`,
        to: '/recruitment',
        tag: 'e-Recruit खुला',
      });
    });
    procurements.slice(0, 3).forEach((p: any) => {
      list.push({
        label: `${p.tenderNumber || p.procurementNo ? `[${p.tenderNumber || p.procurementNo}] ` : ''}${p.title}`,
        to: '/procurement',
        tag: 'बोलपत्र',
      });
    });
    projects.slice(0, 2).forEach((pr: any) => {
      list.push({
        label: `${pr.name} (वडा नं. ${toNepaliDigits(pr.wardNumber || 1)})`,
        to: '/projects',
        tag: 'योजना',
      });
    });
    if (list.length === 0) {
      list.push(
        { label: `${palikaName} — अनलाइन ई-सिफारिस र नागरिक बडापत्र सेवा २४सै घण्टा उपलब्ध छ।`, to: '/citizen-services', tag: 'सेवा' },
        { label: `डिजिटल नक्सा (GIS Twin) र खुला तथ्याङ्क पोर्टलमा वडागत विवरण अद्यावधिक गरिएको छ।`, to: '/gis-map', tag: 'GIS' }
      );
    }
    return list;
  }, [publicNotices, vacancies, procurements, projects, palikaName]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const q = searchQuery.toLowerCase();
    if (q.includes('नक्सा') && !q.includes('gis')) navigate(isAuthenticated ? '/ebps' : '/ebps');
    else if (q.includes('दरखास्त') || q.includes('जागिर') || q.includes('विज्ञापन') || q.includes('शिक्षक') || q.includes('recruit') || q.includes('vacancy')) navigate('/recruitment');
    else if (q.includes('ठेक्का') || q.includes('बोलपत्र') || q.includes('खरिद')) navigate('/procurement');
    else if (q.includes('gis') || q.includes('भू')) navigate('/gis-map');
    else if (q.includes('विपद्') || q.includes('बाढी') || q.includes('सेन्सर')) navigate('/disaster');
    else if (q.includes('योजना') || q.includes('प्रोजेक्ट')) navigate('/projects');
    else if (q.includes('सिफारिस') || q.includes('सेवा')) navigate('/citizen-services');
    else if (q.includes('कर') || q.includes('राजस्व')) navigate('/revenue');
    else if (q.includes('गुनासो')) navigate('/complaints');
    else if (q.includes('पर्यटन')) navigate('/tourism');
    else navigate('/citizen-services');
  };

  const quickServices = [
    {
      title: 'अनलाइन दरखास्त (e-Recruit)',
      desc: 'पदपूर्ति विज्ञापन, अनलाइन आवेदन, QR भुक्तानी र प्रवेशपत्र',
      icon: (
        <img
          src="/e-recruit-emblem.svg"
          alt="अनलाइन दरखास्त (e-Recruit)"
          style={{ width: '40px', height: '40px', objectFit: 'contain', display: 'block' }}
        />
      ),
      to: '/recruitment',
      tag: vacancies.length > 0 ? `विज्ञापन खुला (${toNepaliDigits(vacancies.length)})` : 'अनलाइन दरखास्त',
      highlight: true,
    },
    { title: 'अनलाइन ई-सिफारिस', desc: '४५+ वडा सिफारिस अनलाइनबाटै', icon: <FileCheck2 size={24} color={GOV.navy} />, to: '/citizen-services', tag: 'ई-सेवा' },
    { title: 'डिजिटल नागरिक बडापत्र', desc: 'सेवा शुल्क, समय र कागजात विवरण', icon: <BookOpen size={24} color={GOV.crimson} />, to: '/badapatra', tag: 'बडापत्र' },
    { title: 'घर-नक्सा पास (e-BPS)', desc: 'अनलाइन नक्सा पेश र ट्र्याकिङ', icon: <Building2 size={24} color="#0284c7" />, to: '/ebps', tag: 'भवन' },
    { title: 'स्थानीय कर / राजस्व (e-Tax)', desc: 'सम्पत्ति, भूमि तथा व्यवसाय कर', icon: <CreditCard size={24} color="#d97706" />, to: '/revenue', tag: 'ई-भुक्तानी' },
    { title: 'डिजिटल घर नम्बर जाँच (QR)', desc: 'आधिकारिक घर नम्बर र Plus Code सत्यता जाँच', icon: <Users size={24} color="#059669" />, to: '/verify-house', tag: 'QR जाँच' },
    { title: '३D / GIS डिजिटल नक्सा', desc: 'वडा सिमाना, घरधुरी र पूर्वाधार', icon: <MapPin size={24} color="#7c3aed" />, to: '/gis-map', tag: 'GIS ट्विन' },
    { title: 'गुनासो / हेल्लो प्रमुख', desc: 'प्रत्यक्ष उजुरी तथा सुझाव दर्ता', icon: <AlertTriangle size={24} color="#dc2626" />, to: '/complaints', tag: 'सुनुवाई' },
    { title: 'खुला तथ्याङ्क पोर्टल', desc: 'बजेट, योजना र जनगणना तथ्याङ्क', icon: <Database size={24} color="#0f766e" />, to: '/open-data', tag: 'Open Data' },
    { title: 'एआई पालिका सहायक', desc: '२४सै घण्टा डिजिटल सूचना र सेवा सहायता', icon: <Sparkles size={24} color="#7c3aed" />, to: '/ai-assistant', tag: 'AI Copilot' },
  ];

  return (
    <div style={{ backgroundColor: GOV.bg, minHeight: '100vh' }}>
      {/* ── 1. BREAKING NOTICE TICKER (ताजा सूचना पट्टी) ───────────────────────── */}
      <style>{`
        @keyframes gov-ticker-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .gov-ticker-wrap {
          flex: 1;
          overflow: hidden;
          position: relative;
          mask-image: linear-gradient(to right, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%);
          -webkit-mask-image: linear-gradient(to right, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%);
        }
        .gov-ticker-track {
          display: inline-flex;
          align-items: center;
          gap: 1.75rem;
          white-space: nowrap;
          width: max-content;
          animation: gov-ticker-scroll 34s linear infinite;
        }
        .gov-ticker-wrap:hover .gov-ticker-track {
          animation-play-state: paused;
        }
        .gov-ticker-item:hover {
          color: ${GOV.crimson} !important;
          text-decoration: underline !important;
        }
      `}</style>
      <div style={{ backgroundColor: '#ffffff', borderBottom: `1px solid ${GOV.border}`, padding: '0.45rem 0' }}>
        <div className="gov-container" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0 1.25rem', overflow: 'hidden' }}>
          <span
            style={{
              backgroundColor: GOV.crimson,
              color: '#ffffff',
              fontSize: '0.74rem',
              fontWeight: 800,
              padding: '0.24rem 0.7rem',
              borderRadius: '4px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              flexShrink: 0,
              boxShadow: '0 2px 6px rgba(220, 20, 60, 0.25)',
            }}
          >
            <Megaphone size={13} /> ताजा सूचना
          </span>
          <div className="gov-ticker-wrap" style={{ fontSize: '0.82rem' }}>
            <div className="gov-ticker-track">
              {[...tickerItems, ...tickerItems].map((it, i) => {
                const isUrgent = it.tag.includes('e-Recruit') || it.tag.includes('खुला');
                return (
                  <Link
                    key={i}
                    to={it.to}
                    className="gov-ticker-item"
                    style={{
                      color: '#1e293b',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      fontWeight: 600,
                      transition: 'color 0.15s ease',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.7rem',
                        backgroundColor: isUrgent ? '#fef2f2' : '#e0f2fe',
                        color: isUrgent ? GOV.crimson : GOV.navy,
                        border: isUrgent ? '1px solid #fecaca' : '1px solid #bae6fd',
                        padding: '1px 7px',
                        borderRadius: '4px',
                        fontWeight: 800,
                      }}
                    >
                      {it.tag}
                    </span>
                    <span>{it.label}</span>
                    <span style={{ color: '#cbd5e1', marginLeft: '0.45rem' }}>•</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. OFFICIAL 2-COLUMN HERO + LEADERSHIP GRID ──────────────────────── */}
      <section style={{ padding: '1.35rem 0 1rem' }}>
        <div
          className="gov-container gov-hero-grid"
          style={{
            padding: '0 1.25rem',
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 2.15fr) minmax(300px, 1fr)',
            gap: '1.25rem',
            alignItems: 'stretch',
          }}
        >
          {/* Left: Official Palika Visual Hero Carousel + Citizen Search */}
          <div
            onMouseEnter={() => setSliderPaused(true)}
            onMouseLeave={() => setSliderPaused(false)}
            style={{
              position: 'relative',
              borderRadius: '12px',
              overflow: 'hidden',
              border: `1px solid ${GOV.border}`,
              borderTop: `4px solid ${GOV.crimson}`,
              background: activeSlides.length > 0
                ? '#002057'
                : isPanchpokhari
                  ? `linear-gradient(125deg, rgba(0, 38, 100, 0.92) 0%, rgba(0, 56, 147, 0.85) 55%, rgba(15, 23, 42, 0.88) 100%), url('/hero.jpg') center/cover no-repeat`
                  : `radial-gradient(circle at 85% 20%, rgba(220, 20, 60, 0.22) 0%, transparent 45%), linear-gradient(130deg, #002057 0%, #003893 58%, #0c4a6e 100%)`,
              color: '#ffffff',
              padding: '2rem 1.75rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 6px 20px rgba(0, 38, 100, 0.12)',
            }}
          >
            {/* Dynamic Background Carousel Images */}
            {activeSlides.length > 0 && (
              <>
                {activeSlides.map((slide, idx) => (
                  <img
                    key={slide.id}
                    src={slide.imageUrl}
                    alt={slide.caption || palikaName}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      opacity: idx === safeSlideIndex ? 1 : 0,
                      transition: 'opacity 0.85s ease-in-out',
                      zIndex: 0,
                      pointerEvents: 'none',
                    }}
                  />
                ))}
                {/* Balanced Government Gradient Overlay for Crisp Readability */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 1,
                    pointerEvents: 'none',
                    background:
                      sliderConfig.overlayMode === 'dark'
                        ? 'linear-gradient(115deg, rgba(0, 32, 87, 0.94) 0%, rgba(0, 56, 147, 0.86) 55%, rgba(15, 23, 42, 0.78) 100%)'
                        : sliderConfig.overlayMode === 'light'
                          ? 'linear-gradient(115deg, rgba(0, 32, 87, 0.78) 0%, rgba(0, 56, 147, 0.45) 55%, rgba(15, 23, 42, 0.35) 100%)'
                          : 'linear-gradient(115deg, rgba(0, 32, 87, 0.88) 0%, rgba(0, 56, 147, 0.68) 55%, rgba(15, 23, 42, 0.56) 100%)',
                  }}
                />
              </>
            )}

            <div style={{ position: 'relative', zIndex: 2 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.85rem' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.25)', padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700 }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#22c55e' }} />
                  <span>आधिकारिक डिजिटल पोर्टल • {toNepaliDigits(totalWards)} वडा • एकीकृत ई-सुशासन</span>
                </div>

                {sliderConfig.showCaptions && currentSlide?.caption && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      backgroundColor: 'rgba(15, 23, 42, 0.58)',
                      border: '1px solid rgba(255,255,255,0.28)',
                      padding: '0.24rem 0.75rem',
                      borderRadius: '999px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      color: '#f8fafc',
                    }}
                  >
                    <span>📷 {currentSlide.caption}</span>
                    {currentSlide.ctaLink && (
                      currentSlide.ctaLink.startsWith('http') ? (
                        <a
                          href={currentSlide.ctaLink}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: '#fde047', fontWeight: 800, textDecoration: 'underline', marginLeft: '2px' }}
                        >
                          {currentSlide.ctaLabel || 'हेर्नुहोस् →'}
                        </a>
                      ) : (
                        <Link
                          to={currentSlide.ctaLink}
                          style={{ color: '#fde047', fontWeight: 800, textDecoration: 'underline', marginLeft: '2px' }}
                        >
                          {currentSlide.ctaLabel || 'हेर्नुहोस् →'}
                        </Link>
                      )
                    )}
                  </div>
                )}
              </div>

              <h1 style={{ fontSize: 'clamp(1.45rem, 2.5vw, 2.05rem)', fontWeight: 900, lineHeight: 1.28, margin: '0 0 0.6rem', color: '#ffffff' }}>
                {palikaName}: <span style={{ color: '#fde047' }}>नागरिक सेवा र डिजिटल ट्विन</span>
              </h1>

              <p style={{ fontSize: '0.9rem', color: '#e2e8f0', maxWidth: '660px', margin: '0 0 1.2rem', lineHeight: 1.55 }}>
                {settings?.slogan || 'पारदर्शी स्थानीय सरकार, छिटो अनलाइन ई-सिफारिस, योजना ट्र्याकिङ र भू-स्थानिक (GIS) नक्सामा आधारित आधुनिक विकास।'}
              </p>

              {/* Unified Search Box */}
              <form onSubmit={handleSearch} style={{ maxWidth: '580px', marginBottom: '0.9rem' }}>
                <div style={{ display: 'flex', backgroundColor: '#ffffff', borderRadius: '8px', padding: '0.25rem', boxShadow: '0 6px 20px rgba(0,0,0,0.2)' }}>
                  <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
                    <Search size={16} color={GOV.navy} style={{ marginLeft: '0.65rem', flexShrink: 0 }} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="सिफारिस, घर-नक्सा, बोलपत्र, योजना वा वडा सेवा खोज्नुहोस्..."
                      style={{ width: '100%', border: 'none', outline: 'none', padding: '0.5rem 0.65rem', fontSize: '0.86rem', color: '#0f172a', backgroundColor: 'transparent' }}
                    />
                  </div>
                  <button
                    type="submit"
                    style={{
                      backgroundColor: GOV.crimson,
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '0.5rem 1.15rem',
                      fontWeight: 700,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                    }}
                  >
                    खोज्नुहोस् <ArrowRight size={14} />
                  </button>
                </div>
              </form>

              {/* Quick Tags */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1.25rem' }}>
                {[
                  { label: `अनलाइन दरखास्त (e-Recruit)${vacancies.length > 0 ? ` • ${toNepaliDigits(vacancies.length)} खुला` : ''}`, path: '/recruitment', highlight: true },
                  { label: 'ई-सिफारिस', path: '/citizen-services' },
                  { label: 'डिजिटल नक्सा (GIS)', path: '/gis-map' },
                  { label: 'घर-नक्सा (e-BPS)', path: '/ebps' },
                  { label: 'बोलपत्र / खरिद', path: '/procurement' },
                  { label: 'स्थानीय कर (e-Tax)', path: '/revenue' },
                  { label: 'नागरिक बडापत्र', path: '/badapatra' },
                ].map((t: any) => (
                  <Link
                    key={t.path}
                    to={t.path}
                    style={{
                      backgroundColor: t.highlight ? '#fde047' : 'rgba(255,255,255,0.14)',
                      border: t.highlight ? '1px solid #fbbf24' : '1px solid rgba(255,255,255,0.25)',
                      color: t.highlight ? '#0f172a' : '#f8fafc',
                      textDecoration: 'none',
                      fontSize: '0.75rem',
                      fontWeight: t.highlight ? 800 : 600,
                      padding: '0.24rem 0.7rem',
                      borderRadius: '999px',
                      boxShadow: t.highlight ? '0 2px 8px rgba(250,204,21,0.35)' : 'none',
                    }}
                  >
                    {t.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Bottom Key Census KPIs Strip inside Hero */}
            <div style={{ position: 'relative', zIndex: 2 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))', gap: '0.65rem', paddingTop: '0.9rem', borderTop: '1px solid rgba(255,255,255,0.2)' }}>
                <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '8px', padding: '0.5rem 0.7rem' }}>
                  <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>कुल जनसंख्या</div>
                  <div style={{ fontSize: '1.08rem', fontWeight: 800, color: '#ffffff' }}>{totalPop ? toNepaliDigits(totalPop.toLocaleString()) : '—'}</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '8px', padding: '0.5rem 0.7rem' }}>
                  <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>कुल घरधुरी</div>
                  <div style={{ fontSize: '1.08rem', fontWeight: 800, color: '#fde047' }}>{totalHouseholds ? toNepaliDigits(totalHouseholds.toLocaleString()) : '—'}</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '8px', padding: '0.5rem 0.7rem' }}>
                  <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>वडा संख्या</div>
                  <div style={{ fontSize: '1.08rem', fontWeight: 800, color: '#7dd3fc' }}>{toNepaliDigits(totalWards)} वडा</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '8px', padding: '0.5rem 0.7rem' }}>
                  <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>क्षेत्रफल / साक्षरता</div>
                  <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#86efac' }}>
                    {areaSqKm ? `${toNepaliDigits(areaSqKm)} कि.मि.²` : `${toNepaliDigits(literacyRate || 70)}%`}
                  </div>
                </div>
              </div>

              {/* Carousel Controls: Arrows + Dots */}
              {activeSlides.length > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.7rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    {activeSlides.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={`Slide ${idx + 1}`}
                        onClick={() => setSlideIndex(idx)}
                        style={{
                          width: idx === safeSlideIndex ? '22px' : '8px',
                          height: '8px',
                          borderRadius: '999px',
                          border: 'none',
                          backgroundColor: idx === safeSlideIndex ? '#fde047' : 'rgba(255,255,255,0.45)',
                          cursor: 'pointer',
                          transition: 'all 0.25s ease',
                          padding: 0,
                        }}
                      />
                    ))}
                  </div>

                  {sliderConfig.showArrows && (
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button
                        type="button"
                        aria-label="Previous slide"
                        onClick={() => setSlideIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length)}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          border: '1px solid rgba(255,255,255,0.35)',
                          backgroundColor: 'rgba(15, 23, 42, 0.45)',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <ChevronLeft size={15} />
                      </button>
                      <button
                        type="button"
                        aria-label="Next slide"
                        onClick={() => setSlideIndex((prev) => (prev + 1) % activeSlides.length)}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          border: '1px solid rgba(255,255,255,0.35)',
                          backgroundColor: 'rgba(15, 23, 42, 0.45)',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Official Leadership & Contact Panel (जनप्रतिनिधि तथा प्रमुख अधिकारीहरू) */}
          <div
            style={{
              backgroundColor: GOV.card,
              borderRadius: '12px',
              border: `1px solid ${GOV.border}`,
              borderTop: `4px solid ${GOV.navy}`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)',
              overflow: 'hidden',
            }}
          >
            <div>
              <div style={{ backgroundColor: '#f1f5f9', padding: '0.75rem 1rem', borderBottom: `1px solid ${GOV.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, fontSize: '0.92rem', color: GOV.navy }}>
                  <UserCheck size={17} color={GOV.crimson} />
                  <span>जनप्रतिनिधि तथा प्रमुख अधिकारी</span>
                </div>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: GOV.crimson, backgroundColor: '#fee2e2', padding: '2px 7px', borderRadius: '999px' }}>सम्पर्क</span>
              </div>

              <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {leadershipCards.length > 0 ? (
                  leadershipCards.map((leader, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.55rem 0.65rem',
                        borderRadius: '8px',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderLeft: `3.5px solid ${leader.accent}`,
                      }}
                    >
                      {leader.photo ? (
                        <img src={leader.photo} alt={leader.name} style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                      ) : (
                        <div
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            backgroundColor: `${leader.accent}18`,
                            color: leader.accent,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: '0.88rem',
                            flexShrink: 0,
                          }}
                        >
                          {getInitials(leader.name)}
                        </div>
                      )}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 800, fontSize: '0.86rem', color: GOV.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {leader.name}
                        </div>
                        <div style={{ fontSize: '0.74rem', fontWeight: 700, color: leader.accent }}>
                          {leader.role}
                        </div>
                        {leader.phone && (
                          <div style={{ fontSize: '0.73rem', color: GOV.muted, display: 'flex', alignItems: 'center', gap: '3px', marginTop: '1px' }}>
                            <Phone size={11} /> {leader.phone}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: '1.5rem 0.75rem', textAlign: 'center', color: GOV.muted, fontSize: '0.82rem' }}>
                    {palikaName} का जनप्रतिनिधि र अधिकारीहरूको विवरण लोड हुँदैछ...
                  </div>
                )}
              </div>
            </div>

            <div style={{ padding: '0.65rem 0.9rem', borderTop: `1px solid ${GOV.border}`, backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Link to="/profile" style={{ fontSize: '0.78rem', fontWeight: 700, color: GOV.navy, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                पालिका प्रोफाइल र परिचय <ChevronRight size={14} />
              </Link>
              <Link to="/ai-assistant" style={{ fontSize: '0.76rem', fontWeight: 700, color: '#7c3aed', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                <Sparkles size={13} /> AI सहायक
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. QUICK E-GOVERNANCE CITIZEN SERVICES GRID ──────────────────────── */}
      <section style={{ padding: '1rem 0' }}>
        <div className="gov-container" style={{ padding: '0 1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ width: '4px', height: '20px', backgroundColor: GOV.crimson, borderRadius: '2px', display: 'inline-block' }} />
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: GOV.navy }}>
                द्रुत अनलाइन नागरिक सेवाहरू (Citizen E-Services)
              </h2>
            </div>
            <Link to="/citizen-services" style={{ fontSize: '0.82rem', fontWeight: 700, color: GOV.crimson, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              अनलाइन ई-सिफारिस पोर्टलमा जानुहोस् <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(245px, 1fr))', gap: '0.9rem' }}>
            {quickServices.map((svc: any) => (
              <Link
                key={svc.title}
                to={svc.to}
                style={{
                  backgroundColor: svc.highlight ? '#fffbeb' : GOV.card,
                  border: svc.highlight ? '1.5px solid #f59e0b' : `1px solid ${GOV.border}`,
                  borderRadius: '10px',
                  padding: '1rem',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.8rem',
                  boxShadow: svc.highlight ? '0 4px 14px rgba(245, 158, 11, 0.14)' : '0 2px 8px rgba(15,23,42,0.03)',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = svc.highlight ? '0 8px 20px rgba(217, 119, 6, 0.22)' : '0 8px 18px rgba(0, 56, 147, 0.1)';
                  e.currentTarget.style.borderColor = svc.highlight ? '#d97706' : GOV.navy;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = svc.highlight ? '0 4px 14px rgba(245, 158, 11, 0.14)' : '0 2px 8px rgba(15,23,42,0.03)';
                  e.currentTarget.style.borderColor = svc.highlight ? '#f59e0b' : GOV.border;
                }}
              >
                <div style={{ padding: svc.highlight ? '0.25rem' : '0.6rem', borderRadius: '10px', backgroundColor: svc.highlight ? '#fef3c7' : '#f1f5f9', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {svc.icon}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', marginBottom: '0.2rem' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.88rem', color: svc.highlight ? '#92400e' : GOV.text }}>{svc.title}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.76rem', color: GOV.muted, lineHeight: 1.4 }}>{svc.desc}</p>
                  <span style={{ display: 'inline-block', marginTop: '0.4rem', fontSize: '0.69rem', fontWeight: 800, color: svc.highlight ? '#ffffff' : GOV.navy, backgroundColor: svc.highlight ? GOV.crimson : '#eff6ff', padding: '2px 8px', borderRadius: '4px' }}>
                    {svc.tag} →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4. TABBED OFFICIAL NOTICE BOARD + WARD OFFICES DIRECTORY ─────────── */}
      <section style={{ padding: '1rem 0' }}>
        <div
          className="gov-container gov-notice-grid"
          style={{
            padding: '0 1.25rem',
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.9fr) minmax(290px, 1fr)',
            gap: '1.25rem',
          }}
        >
          {/* Left: Tabbed Information & Notice Board */}
          <div style={{ backgroundColor: GOV.card, borderRadius: '12px', border: `1px solid ${GOV.border}`, overflow: 'hidden', boxShadow: '0 2px 10px rgba(15,23,42,0.04)', display: 'flex', flexDirection: 'column' }}>
            {/* Tabs Header */}
            <div style={{ display: 'flex', flexWrap: 'wrap', backgroundColor: '#f1f5f9', borderBottom: `2px solid ${GOV.navy}` }}>
              {[
                { id: 'notices', label: `सूचना, समाचार र गतिविधि (${toNepaliDigits(publicNotices.length)})` },
                { id: 'vacancies', label: `अनलाइन दरखास्त (${toNepaliDigits(vacancies.length)})`, highlight: true },
                { id: 'procurement', label: `ई-बोलपत्र / खरिद (${toNepaliDigits(procurements.length)})` },
                { id: 'projects', label: `योजना तथा कार्यक्रम (${toNepaliDigits(projects.length)})` },
                { id: 'badapatra', label: 'नागरिक बडापत्र सेवा' },
                { id: 'tourism', label: `पर्यटन तथा सम्पदा (${toNepaliDigits(destinations.length)})` },
              ].map((t: any) => {
                const active = activeNoticeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setNoticeTab(t.id as any)}
                    style={{
                      padding: '0.72rem 0.9rem',
                      border: 'none',
                      backgroundColor: active ? GOV.navy : t.highlight ? '#fef3c7' : 'transparent',
                      color: active ? '#ffffff' : t.highlight ? '#92400e' : '#334155',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <span>{t.label}</span>
                    {t.highlight && vacancies.length > 0 && (
                      <span style={{ fontSize: '0.66rem', fontWeight: 800, backgroundColor: GOV.crimson, color: '#fff', padding: '1px 5px', borderRadius: '999px' }}>
                        खुला
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div style={{ padding: '1rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {activeNoticeTab === 'notices' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
                  {publicNotices.length > 0 ? publicNotices.slice(0, 6).map((n: any, i: number) => (
                    <Link
                      key={n.id || i}
                      to={n.actionUrl || '/notices'}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid #bae6fd', textDecoration: 'none', color: 'inherit', backgroundColor: '#f0f9ff' }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '2px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, backgroundColor: n.category === 'recruitment' ? GOV.crimson : GOV.navy, color: '#ffffff', padding: '1px 6px', borderRadius: '4px' }}>
                            {n.category === 'service_delivery'
                              ? 'सेवा प्रवाह'
                              : n.category === 'recruitment'
                                ? 'कर्मचारी पदपूर्ति'
                                : n.category === 'procurement'
                                  ? 'खरिद / बोलपत्र'
                                  : n.category === 'training'
                                    ? 'तालिम'
                                    : n.category === 'news'
                                      ? 'समाचार'
                                      : n.category === 'press_release'
                                        ? 'विज्ञप्ति'
                                        : n.category === 'activity'
                                          ? 'गतिविधि'
                                          : 'सूचना'}
                          </span>
                          {n.referenceNo && <span style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 700 }}>{n.referenceNo}</span>}
                          {n.publishedDateBs && <span style={{ fontSize: '0.72rem', color: '#0369a1', fontWeight: 700 }}>{n.publishedDateBs}</span>}
                          {n.attachmentUrl && <span style={{ fontSize: '0.68rem', backgroundColor: '#fee2e2', color: '#b91c1c', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>PDF</span>}
                        </div>
                        <div style={{ fontWeight: 800, fontSize: '0.88rem', color: GOV.text }}>{n.title}</div>
                      </div>
                      <span style={{ fontSize: '0.74rem', color: GOV.navy, fontWeight: 800, flexShrink: 0 }}>हेर्नुहोस् →</span>
                    </Link>
                  )) : (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '1.75rem 1rem', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1', gap: '0.5rem' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: GOV.text }}>हाल नयाँ सूचना वा समाचार प्रकाशित गरिएको छैन।</div>
                      <Link to="/notices" style={{ color: GOV.navy, fontWeight: 700, fontSize: '0.82rem' }}>सूचना, समाचार तथा गतिविधि केन्द्र खोल्नुहोस् →</Link>
                    </div>
                  )}
                </div>
              )}

              {activeNoticeTab === 'vacancies' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
                  {vacancies.length > 0 ? vacancies.slice(0, 5).map((v: any, i: number) => (
                    <Link
                      key={v.id || i}
                      to="/recruitment"
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid #fde68a', textDecoration: 'none', color: 'inherit', backgroundColor: '#fffbeb' }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '2px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, backgroundColor: GOV.crimson, color: '#ffffff', padding: '1px 6px', borderRadius: '4px' }}>
                            वि.नं. {v.vacancyNo || 'खुला'}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: '#92400e', fontWeight: 700 }}>{v.employmentType || 'करार सेवा'}</span>
                          {v.openingsCount && (
                            <span style={{ fontSize: '0.7rem', color: GOV.muted }}>• माग संख्या: {toNepaliDigits(v.openingsCount)}</span>
                          )}
                        </div>
                        <div style={{ fontWeight: 800, fontSize: '0.88rem', color: GOV.text }}>{v.title}</div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#059669' }}>दस्तुर: रु. {toNepaliDigits(v.applicationFee || 0)}</div>
                        <span style={{ fontSize: '0.74rem', color: GOV.navy, fontWeight: 800 }}>आवेदन दिनुहोस् →</span>
                      </div>
                    </Link>
                  )) : (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '1.75rem 1rem', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1', gap: '0.5rem' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: GOV.text }}>हाल खुला पदपूर्ति विज्ञापन उपलब्ध छैन।</div>
                      <Link to="/recruitment" style={{ color: GOV.navy, fontWeight: 700, fontSize: '0.82rem' }}>e-Recruit पोर्टल र पुराना नतिजा हेर्नुहोस् →</Link>
                    </div>
                  )}
                </div>
              )}

              {activeNoticeTab === 'procurement' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
                  {procurements.length > 0 ? procurements.slice(0, 5).map((p: any, i: number) => (
                    <Link
                      key={p.id || i}
                      to="/procurement"
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 0.8rem', borderRadius: '8px', border: '1px solid #e2e8f0', textDecoration: 'none', color: 'inherit', backgroundColor: '#fafcff' }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '2px' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, backgroundColor: '#fee2e2', color: GOV.crimson, padding: '1px 6px', borderRadius: '4px' }}>
                            {p.tenderNumber || p.procurementNo || 'सूचना'}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: GOV.muted }}>{p.method || 'बोलपत्र'}</span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.86rem', color: GOV.text }}>{p.title}</div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669' }}>{p.status || 'सक्रिय'}</div>
                        <span style={{ fontSize: '0.72rem', color: GOV.navy, fontWeight: 700 }}>विवरण हेर्नुहोस् →</span>
                      </div>
                    </Link>
                  )) : (
                    <div
                      style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                        padding: '2rem 1.25rem',
                        backgroundColor: '#f8fafc',
                        borderRadius: '10px',
                        border: '1px dashed #cbd5e1',
                        gap: '0.6rem',
                      }}
                    >
                      <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: '#e0f2fe', color: GOV.navy, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Megaphone size={22} />
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: GOV.text }}>
                        हाल नयाँ ई-बोलपत्र / खरिद सूचना प्रकाशित छैन।
                      </div>
                      <div style={{ fontSize: '0.8rem', color: GOV.muted, maxWidth: '420px', lineHeight: 1.5 }}>
                        पालिकाका विगतका ठेक्कापट्टा, वार्षिक खरिद योजना तथा बोलपत्रसम्बन्धी सम्पूर्ण विवरण खरिद पोर्टलबाट हेर्न सकिन्छ।
                      </div>
                      <Link
                        to="/procurement"
                        style={{
                          marginTop: '0.35rem',
                          backgroundColor: GOV.navy,
                          color: '#ffffff',
                          padding: '0.45rem 0.95rem',
                          borderRadius: '6px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        खरिद तथा बोलपत्र पोर्टल हेर्नुहोस् →
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {activeNoticeTab === 'projects' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
                  {projects.length > 0 ? projects.slice(0, 5).map((pr: any, i: number) => {
                    const prog = Number(pr.physicalProgressPercent || pr.progressPercentage || 0);
                    return (
                      <Link
                        key={pr.id || i}
                        to="/projects"
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 0.8rem', borderRadius: '8px', border: '1px solid #e2e8f0', textDecoration: 'none', color: 'inherit', backgroundColor: '#fafcff' }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '2px' }}>
                            <span style={{ fontSize: '0.7rem', fontWeight: 800, backgroundColor: '#e0f2fe', color: GOV.navy, padding: '1px 6px', borderRadius: '4px' }}>
                              वडा नं. {toNepaliDigits(pr.wardNumber || 1)}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: GOV.muted }}>{pr.projectCode || pr.sector || ''}</span>
                          </div>
                          <div style={{ fontWeight: 700, fontSize: '0.86rem', color: GOV.text }}>{pr.name}</div>
                        </div>
                        <div style={{ width: '95px', textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: GOV.navy }}>{toNepaliDigits(prog)}% प्रगति</div>
                          <div style={{ height: '5px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden', marginTop: '4px' }}>
                            <div style={{ width: `${Math.min(100, Math.max(10, prog))}%`, height: '100%', backgroundColor: '#10b981' }} />
                          </div>
                        </div>
                      </Link>
                    );
                  }) : (
                    <div style={{ padding: '1.5rem', textAlign: 'center', color: GOV.muted, fontSize: '0.85rem' }}>
                      वार्षिक योजना तथा कार्यक्रमहरू हेर्न <Link to="/projects" style={{ color: GOV.navy, fontWeight: 700 }}>योजना पोर्टल</Link> मा जानुहोस्।
                    </div>
                  )}
                </div>
              )}

              {activeNoticeTab === 'badapatra' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.65rem', flex: 1, alignContent: 'start' }}>
                  {[
                    { name: 'जन्म / मृत्यु / विवाह दर्ता', fee: 'निःशुल्क (३५ दिनभित्र)', time: 'सोही दिन' },
                    { name: 'नाता प्रमाणित / नागरिकता सिफारिस', fee: 'तोकिएको वडा दस्तुर', time: 'तत्काल / सोही दिन' },
                    { name: 'घर बाटो / चार किल्ला प्रमाणित', fee: 'तोकिएको दस्तुर', time: '१ कार्यदिन' },
                    { name: 'व्यवसाय दर्ता तथा नवीकरण', fee: 'वर्ग अनुसार दस्तुर', time: 'सोही दिन' },
                  ].map((b, i) => (
                    <div key={i} style={{ padding: '0.7rem', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#fafcff' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.84rem', color: GOV.navy, marginBottom: '4px' }}>{b.name}</div>
                      <div style={{ fontSize: '0.74rem', color: GOV.muted }}>दस्तुर: {b.fee}</div>
                      <div style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 700 }}>समय: {b.time}</div>
                    </div>
                  ))}
                  {badapatraSummary?.stats?.totalServices && (
                    <div style={{ gridColumn: '1 / -1', fontSize: '0.8rem', color: GOV.navy, fontWeight: 700, paddingTop: '0.25rem' }}>
                      कुल {toNepaliDigits(badapatraSummary.stats.totalServices)} सेवाहरू डिजिटल नागरिक बडापत्रमा सूचीकृत छन् → <Link to="/badapatra">सबै हेर्नुहोस्</Link>
                    </div>
                  )}
                </div>
              )}

              {activeNoticeTab === 'tourism' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.7rem', flex: 1, alignContent: 'start' }}>
                  {destinations.length > 0 ? destinations.slice(0, 4).map((d: any, i: number) => (
                    <Link
                      key={d.id || i}
                      to="/tourism"
                      style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0', textDecoration: 'none', color: 'inherit', backgroundColor: '#fafcff' }}
                    >
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: GOV.crimson, marginBottom: '2px' }}>
                        वडा नं. {toNepaliDigits(d.wardNo || 1)}{d.altitudeMeters ? ` • ${toNepaliDigits(d.altitudeMeters)}m` : ''}
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '0.86rem', color: GOV.text }}>{d.name}</div>
                      <div style={{ fontSize: '0.75rem', color: GOV.muted, marginTop: '3px', lineHeight: 1.4 }}>
                        {(d.description || '').slice(0, 85)}{(d.description || '').length > 85 ? '...' : ''}
                      </div>
                    </Link>
                  )) : (
                    <div style={{ padding: '1rem', color: GOV.muted, fontSize: '0.84rem' }}>
                      पर्यटन तथा सांस्कृतिक सम्पदाहरू हेर्न <Link to="/tourism" style={{ color: GOV.navy, fontWeight: 700 }}>पर्यटन पृष्ठ</Link> खोल्नुहोस्।
                    </div>
                  )}
                </div>
              )}

              <div style={{ marginTop: 'auto', paddingTop: '0.75rem', borderTop: '1px dashed #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                <Link to="/progress-reports" style={{ color: GOV.navy, fontWeight: 700, textDecoration: 'none' }}>
                  ३३ विषयगत प्रगति प्रतिवेदन हेर्नुहोस् →
                </Link>
                <Link to="/procurement" style={{ color: GOV.crimson, fontWeight: 700, textDecoration: 'none' }}>
                  सबै सूचना र बोलपत्र →
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Ward Directory + Emergency SOS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Ward Directory Card */}
            <div style={{ backgroundColor: GOV.card, borderRadius: '12px', border: `1px solid ${GOV.border}`, overflow: 'hidden', boxShadow: '0 2px 10px rgba(15,23,42,0.04)' }}>
              <div style={{ backgroundColor: GOV.navy, color: '#ffffff', padding: '0.72rem 1rem', fontWeight: 800, fontSize: '0.88rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>वडा कार्यालयहरू ({toNepaliDigits(wardList.length)} वडा)</span>
                <Link to="/gis-map" style={{ color: '#fde047', fontSize: '0.74rem', textDecoration: 'none' }}>नक्सामा हेर्नुहोस्</Link>
              </div>
              <div style={{ maxHeight: '250px', overflowY: 'auto', padding: '0.55rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {wardList.map((w) => (
                  <Link
                    key={w.wardNo}
                    to={`/gis-map?ward=${w.wardNo}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.45rem 0.65rem',
                      borderRadius: '6px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      textDecoration: 'none',
                      color: GOV.text,
                      fontSize: '0.8rem',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, color: GOV.navy }}>{w.name}</div>
                      {w.chairperson && <div style={{ fontSize: '0.71rem', color: GOV.muted }}>{w.chairperson}</div>}
                    </div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0284c7' }}>
                      {w.phone || 'विवरण →'}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Emergency Numbers Card */}
            <div style={{ backgroundColor: '#fff5f5', borderRadius: '12px', border: '1px solid #fecaca', borderLeft: `4px solid ${GOV.crimson}`, padding: '0.85rem 1rem' }}>
              <div style={{ fontWeight: 800, fontSize: '0.86rem', color: '#991b1b', marginBottom: '0.55rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <PhoneCall size={15} /> आकस्मिक सेवा र हेल्पलाइन (२४/७)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem', fontSize: '0.78rem' }}>
                <div style={{ background: '#ffffff', padding: '0.4rem 0.55rem', borderRadius: '6px', border: '1px solid #fee2e2' }}>
                  <div style={{ color: '#64748b', fontSize: '0.68rem' }}>प्रहरी (Police)</div>
                  <strong style={{ color: '#991b1b' }}>{settings?.emergency_police || '१००'}</strong>
                </div>
                <div style={{ background: '#ffffff', padding: '0.4rem 0.55rem', borderRadius: '6px', border: '1px solid #fee2e2' }}>
                  <div style={{ color: '#64748b', fontSize: '0.68rem' }}>एम्बुलेन्स</div>
                  <strong style={{ color: '#047857' }}>{settings?.emergency_ambulance || '१०२'}</strong>
                </div>
                <div style={{ background: '#ffffff', padding: '0.4rem 0.55rem', borderRadius: '6px', border: '1px solid #fee2e2' }}>
                  <div style={{ color: '#64748b', fontSize: '0.68rem' }}>दमकल (Fire)</div>
                  <strong style={{ color: '#b45309' }}>{settings?.emergency_fire || '१०१'}</strong>
                </div>
                <div style={{ background: '#ffffff', padding: '0.4rem 0.55rem', borderRadius: '6px', border: '1px solid #fee2e2' }}>
                  <div style={{ color: '#64748b', fontSize: '0.68rem' }}>विपद् उद्धार</div>
                  <strong style={{ color: GOV.navy }}>{settings?.emergency_disaster || '११४४'}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. LIVE IOT HYDROMET & DISASTER MONITORING BAR ───────────────────── */}
      <section style={{ padding: '0.75rem 0' }}>
        <div className="gov-container" style={{ padding: '0 1.25rem' }}>
          <div
            style={{
              backgroundColor: GOV.card,
              border: `1px solid ${GOV.border}`,
              borderLeft: '4px solid #0284c7',
              borderRadius: '10px',
              padding: '0.9rem 1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
              boxShadow: '0 2px 8px rgba(15,23,42,0.03)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '10px', backgroundColor: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Waves size={22} color="#0284c7" />
              </div>
              <div>
                <div style={{ fontSize: '0.73rem', fontWeight: 800, color: '#0284c7' }}>
                  प्रत्यक्ष विपद् तथा IoT सेन्सर अनुगमन ({palikaName})
                </div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: GOV.text }}>
                  {sensors.length > 0
                    ? `${sensors[0].name}: ${sensors[0].lastValue ?? 'सामान्य'} ${sensors[0].unit || ''} (${sensors[0].status || 'Normal'})`
                    : `सक्रिय विपद् पूर्वसूचना र सुरक्षित आश्रयस्थल अनुगमन प्रणाली चालु छ`}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <Link
                to="/disaster"
                style={{ backgroundColor: GOV.navy, color: '#ffffff', padding: '0.48rem 0.95rem', borderRadius: '6px', fontWeight: 700, fontSize: '0.8rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Video size={14} /> विपद् तथा पूर्वसूचना हेर्नुहोस्
              </Link>
              <button
                type="button"
                onClick={() => setShowCommandDashboard((v) => !v)}
                style={{ backgroundColor: '#eff6ff', color: GOV.navy, border: `1px solid ${GOV.navy}40`, padding: '0.48rem 0.95rem', borderRadius: '6px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <LayoutDashboard size={14} /> {showCommandDashboard ? 'एकीकृत ड्यासबोर्ड लुकाउनुहोस्' : 'एकीकृत कमान्ड ड्यासबोर्ड हेर्नुहोस्'}
              </button>
            </div>
          </div>

          {showCommandDashboard && (
            <div style={{ marginTop: '1rem', backgroundColor: '#ffffff', borderRadius: '12px', border: `1px solid ${GOV.border}`, padding: '1rem' }}>
              <React.Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: GOV.muted }}>कमाण्ड सेन्टर ड्यासबोर्ड लोड हुँदैछ...</div>}>
                <LazyDashboardOverview readOnly={true} defaultTab="executive" />
              </React.Suspense>
            </div>
          )}
        </div>
      </section>

      {/* ── 6. INTERACTIVE GIS DIGITAL TWIN MAP SECTION ──────────────────────── */}
      <section style={{ padding: '1rem 0' }}>
        <div className="gov-container" style={{ padding: '0 1.25rem' }}>
          <div style={{ backgroundColor: GOV.card, borderRadius: '12px', border: `1px solid ${GOV.border}`, boxShadow: '0 4px 14px rgba(15,23,42,0.04)', padding: '1.25rem', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.9rem', borderBottom: `1px solid ${GOV.border}`, paddingBottom: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: GOV.crimson }}>भौगोलिक सूचना प्रणाली (GIS Digital Twin)</div>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: GOV.navy }}>
                  {palikaName} — वडा नक्सा, पूर्वाधार र सेवा केन्द्रहरू
                </h2>
              </div>
              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <Link
                  to="/gis-map"
                  style={{ backgroundColor: GOV.navy, color: '#ffffff', padding: '0.48rem 0.95rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                >
                  <Layers size={14} /> पूर्ण GIS नक्सा खोल्नुहोस्
                </Link>
                <Link
                  to="/land-classification"
                  style={{ backgroundColor: '#f1f5f9', color: GOV.text, padding: '0.48rem 0.95rem', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px', border: `1px solid ${GOV.border}` }}
                >
                  <Compass size={14} /> भू-उपयोग नक्सा
                </Link>
              </div>
            </div>
            <React.Suspense fallback={<div style={{ padding: '2.5rem', textAlign: 'center', color: GOV.muted }}>GIS नक्सा लोड हुँदैछ...</div>}>
              <LazyGisMapPage isPublic={true} />
            </React.Suspense>
          </div>
        </div>
      </section>

      {/* ── 7. INTEGRATED DIGITAL MODULES DIRECTORY (Collapsible/Organized) ──── */}
      <section style={{ padding: '0.75rem 0 1.5rem' }}>
        <div className="gov-container" style={{ padding: '0 1.25rem' }}>
          <PublicModulesDirectory />
        </div>
      </section>
    </div>
  );
};

export default Home;

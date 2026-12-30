import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTenant } from '../../context/TenantContext';
import { useAuth } from '../../context/AuthContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { api } from '../../api/client';
import { municipalityApi } from '../../api/municipality';
import { adToBs, isVacancyOpen, toNepaliDigits } from '../../utils/nepaliCalendar';
import {
  Search,
  ChevronDown,
  Calendar,
  Phone,
  Shield,
  User,
  Menu,
  X,
  LayoutGrid,
  FileCheck2,
  MapPin,
  Layers,
  CreditCard,
  AlertTriangle,
  Building2,
  BookOpen,
  HeartPulse,
  GraduationCap,
  Sprout,
  Compass,
  TrendingUp,
  Database,
  Landmark,
  Briefcase,
  Tv,
  Droplets,
  LogOut,
  Coins,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import './shell.css';

const GOV = {
  navy: 'var(--dt-brand-primary, #264F8B)',
  navyDark: 'var(--dt-brand-primary-dark, #1C3B6A)',
  crimson: 'var(--dt-brand-accent, #CC1424)',
  crimsonDark: 'var(--dt-brand-accent-dark, #A3101D)',
  bg: 'var(--dt-surface, #ffffff)',
  surface: 'var(--dt-bg, #f8fafc)',
  border: 'var(--dt-border, #e2e8f0)',
  text: 'var(--dt-text-main, #1e293b)',
  muted: 'var(--dt-text-muted, #475569)',
};

const MEGA_MENU_GROUPS = [
  {
    title: 'एकद्वार तथा नागरिक सेवा',
    color: '#2460B9',
    items: [
      { label: 'एकद्वार प्रतीक्षा TV डिस्प्ले (OSSD)', to: '/ossd-tv', icon: <Tv size={14} />, highlight: true },
      { label: 'सेवाग्राही सन्तुष्टि (QR पृष्ठपोषण)', to: '/ossd-feedback', icon: <UserCheck size={14} />, highlight: true },
      { label: 'अनलाइन ई-सिफारिस (४५+)', to: '/citizen-services', icon: <FileCheck2 size={14} /> },
      { label: 'डिजिटल नागरिक बडापत्र', to: '/badapatra', icon: <BookOpen size={14} /> },
      { label: 'अनलाइन दरखास्त (e-Recruit)', to: '/recruitment', icon: <Briefcase size={14} /> },
      { label: 'खुला नागरिक तालिम पोर्टल', to: '/open-training', icon: <GraduationCap size={14} /> },
      { label: 'व्यवसाय दर्ता र इजाजत', to: '/business-registration', icon: <Briefcase size={14} /> },
      { label: 'प्रमाणपत्र प्रमाणीकरण (QR)', to: '/verify-certificate', icon: <FileCheck2 size={14} /> },
    ],
  },
  {
    title: 'योजना, राजस्व र पारदर्शिता',
    color: '#059669',
    items: [
      { label: 'वार्षिक योजना तथा कार्यक्रम', to: '/projects', icon: <Layers size={14} /> },
      { label: 'एकीकृत विषयगत प्रतिवेदन', to: '/progress-reports', icon: <TrendingUp size={14} /> },
      { label: 'एक-पृष्ठ समग्र प्रतिवेदन (One-Pager)', to: '/public-report', icon: <FileCheck2 size={14} />, highlight: true },
      { label: 'स्थानीय कर र राजस्व (e-Tax)', to: '/revenue', icon: <CreditCard size={14} /> },
      { label: 'सूचना, समाचार र गतिविधि', to: '/notices', icon: <BookOpen size={14} /> },
      { label: 'खुला तथ्याङ्क (Open Data)', to: '/open-data', icon: <Database size={14} /> },
      { label: 'सामाजिक परीक्षण र सुशासन', to: '/social-audit', icon: <BookOpen size={14} /> },
    ],
  },
  {
    title: 'भौतिक पूर्वाधार र GIS नक्सा',
    color: '#0284c7',
    items: [
      { label: 'एकीकृत GIS डिजिटल नक्सा', to: '/gis-map', icon: <MapPin size={14} /> },
      { label: 'अनलाइन नक्सा पास (e-BPS)', to: '/ebps', icon: <Building2 size={14} /> },
      { label: 'जग्गा वर्गीकरण र भू-उपयोग', to: '/land-classification', icon: <Layers size={14} /> },
      { label: 'सडक सञ्जाल (MTMP)', to: '/roads', icon: <Compass size={14} /> },
      { label: 'खानेपानी र सरसफाइ (WASH)', to: '/wash', icon: <Droplets size={14} /> },
      { label: 'विपद् व्यवस्थापन र पूर्वसूचना', to: '/disaster', icon: <AlertTriangle size={14} /> },
    ],
  },
  {
    title: 'आर्थिक, कृषि र सामाजिक विकास',
    color: '#1C3B6A',
    items: [
      { label: 'कृषि तथा पशुसेवा (एकीकृत)', to: '/agriculture', icon: <Sprout size={14} /> },
      { label: 'रोजगार सेवा केन्द्र (ESC)', to: '/employment', icon: <Briefcase size={14} /> },
      { label: 'पर्यटन र सांस्कृतिक सम्पदा', to: '/tourism', icon: <Compass size={14} /> },
      { label: 'वातावरण र नदीजन्य स्रोत', to: '/environment', icon: <Sprout size={14} /> },
      { label: 'बजार अनुगमन तथा उपभोक्ता हित', to: '/market-inspection', icon: <Briefcase size={14} /> },
      { label: 'संघ-संस्था (NGO/CBO)', to: '/organizations', icon: <Building2 size={14} /> },
    ],
  },
];

export const GovPublicHeader: React.FC = () => {
  const { settings, tenantId, isPathAllowed, isRestrictedPackage } = useTenant();
  const { isAuthenticated, user, logout } = useAuth();
  const { fiscalYears, activeFiscalYear, setActiveFiscalYear } = useFiscalYear();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [fontScale, setFontScale] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('mdt_gov_font_scale'));
      return saved >= 80 && saved <= 130 ? saved : 100;
    } catch {
      return 100;
    }
  });
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  const isPanchpokhari = !tenantId || tenantId === 'panchpokhari';
  const palikaName = settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह डिजिटल पोर्टल');
  const isMunicipality = palikaName.includes('नगरपालिका') && !palikaName.includes('गाउँपालिका');
  const officeTitle =
    settings?.office_title && (!isMunicipality || !settings.office_title.includes('गाउँ'))
      ? settings.office_title
      : isMunicipality
      ? 'नगर कार्यपालिकाको कार्यालय'
      : 'गाउँकार्यपालिकाको कार्यालय';
  const locationText =
    settings?.location ||
    (settings?.headquarters && settings?.district
      ? `${settings.headquarters}, ${settings.district}`
      : isPanchpokhari
      ? 'बागमती प्रदेश, नेपाल'
      : settings?.province || 'नेपाल');
  const provinceText = `${settings?.local_gov_type || 'स्थानीय सरकार'} • ${settings?.province || (isPanchpokhari ? 'बागमती प्रदेश' : 'नेपाल')}`;

  const { data: wardsData = [], isFetched: isWardsFetched } = useQuery<any[]>({
    queryKey: ['public-header-wards-db', tenantId],
    queryFn: () => municipalityApi.getWards().catch(() => []),
    staleTime: 5 * 60 * 1000,
  });

  const { data: wardGeo } = useQuery<any>({
    queryKey: ['public-header-wards', tenantId],
    queryFn: () => api.get('/demographics/ward-boundaries').then((r: any) => r?.features ? r : r?.data || r),
    enabled: isWardsFetched && (!Array.isArray(wardsData) || wardsData.length === 0),
    staleTime: 10 * 60 * 1000,
  });

  const { data: openVacancies = [] } = useQuery<any[]>({
    queryKey: ['public-header-vacancies', tenantId],
    queryFn: () =>
      api
        .get('/recruitment/vacancies')
        .then((r: any) => {
          const list = Array.isArray(r) ? r : r?.data || r?.items || [];
          return list.filter(isVacancyOpen);
        })
        .catch(() => []),
    staleTime: 5 * 60 * 1000,
  });

  const wardsList = useMemo(() => {
    const normalizeItems = (items: { wardNo: number; name: string; chairperson?: string; phone?: string }[]) => {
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
      const dbWards = normalizeItems(
        wardsData.map((w: any) => {
          const wardNo = Number(w?.wardNo ?? w?.wardNumber ?? w?.ward_no ?? w?.ward_number ?? 0);
          return {
            wardNo,
            name: w?.name || `वडा नं. ${wardNo}`,
            chairperson: w?.wardChairName || w?.chairperson || '',
            phone: w?.phone || '',
          };
        })
      );
      if (dbWards.length > 0) return dbWards;
    }

    const feats = wardGeo?.features;
    if (Array.isArray(feats) && feats.length > 0) {
      const geoWards = normalizeItems(
        feats.map((f: any) => {
          const p = f?.properties || {};
          const wardNo = Number(p.ward_no ?? p.ward_number ?? p.WARD ?? 0);
          return {
            wardNo,
            name: p.ward_name || p.name || `वडा नं. ${wardNo}`,
            chairperson: p.chairperson || p.ward_chair_name || '',
            phone: p.phone || '',
          };
        })
      );
      if (geoWards.length > 0) return geoWards;
    }

    const cnt = Number(settings?.total_wards) || 8;
    return Array.from({ length: cnt }, (_, i) => ({
      wardNo: i + 1,
      name: `वडा नं. ${i + 1}`,
      chairperson: '',
      phone: '',
    }));
  }, [wardsData, wardGeo, settings?.total_wards]);

  // Nepali BS Date (consistent Devanagari digits matching आ.व.)
  const nepaliDateStr = useMemo(() => {
    try {
      const todayAd = new Date().toISOString().split('T')[0];
      const bs = adToBs(todayAd);
      const parts = bs.split('-');
      const formatted = parts.length === 3 ? `वि.सं. ${parts[0]}/${parts[1]}/${parts[2]}` : `वि.सं. ${bs}`;
      return toNepaliDigits(formatted);
    } catch {
      return 'वि.सं. २०८३';
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('mdt_gov_font_scale', String(fontScale));
    } catch {
      // ignore storage quota errors
    }
    const scalePct = `${fontScale}%`;
    document.documentElement.style.setProperty('--gov-font-scale', scalePct);
    document.documentElement.style.fontSize = fontScale === 100 ? '' : scalePct;
    document.body.style.fontSize = fontScale === 100 ? '' : `${((16 * fontScale) / 100).toFixed(1)}px`;
    const el = document.querySelector('.public-portal-layout') as HTMLElement | null;
    if (el) {
      el.style.fontSize = '';
    }
    return () => {
      document.documentElement.style.fontSize = '';
      document.body.style.fontSize = '';
    };
  }, [fontScale]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
        setMegaMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveDropdown(null);
        setMegaMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim().toLowerCase();
    if (!q) return;
    if (q.includes('नक्सा') && !q.includes('gis')) navigate('/ebps');
    else if (q.includes('gis') || q.includes('भू')) navigate('/gis-map');
    else if (q.includes('योजना') || q.includes('बजेट')) navigate('/projects');
    else if (q.includes('दरखास्त') || q.includes('जागिर') || q.includes('विज्ञापन') || q.includes('शिक्षक') || q.includes('कर्मचारी') || q.includes('recruit') || q.includes('vacancy')) navigate('/recruitment');
    else if (q.includes('सिफारिस') || q.includes('बडापत्र')) navigate('/citizen-services');
    else if (q.includes('कर') || q.includes('राजस्व')) navigate('/revenue');
    else if (q.includes('गुनासो')) navigate('/complaints');
    else if (q.includes('विपद्') || q.includes('बाढी')) navigate('/disaster');
    else navigate('/demographics/analytics');
    setSearchTerm('');
  };

  return (
    <div ref={navRef} className="dt-pub-header-wrap">
      {/* ── TIER 1: CALM OFFICIAL MoFAGA UTILITY BAR ─────────────────────────── */}
      <div className="dt-pub-utility-bar">
        <div className="gov-container dt-pub-utility-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: '#ffffff', fontWeight: 500 }}>
              <Calendar size={12} /> {nepaliDateStr}
            </span>
            <span style={{ opacity: 0.35 }}>|</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: '#e2e8f0', fontWeight: 500 }}>
              <Coins size={12} /> आ.व.
              <select
                aria-label="आर्थिक वर्ष"
                value={activeFiscalYear}
                onChange={(e) => setActiveFiscalYear(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '0.76rem',
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                {activeFiscalYear && !fiscalYears.some((f) => f.name === activeFiscalYear) && (
                  <option value={activeFiscalYear} style={{ color: '#0f172a' }}>{activeFiscalYear}</option>
                )}
                {fiscalYears.map((fy) => (
                  <option key={fy.id || fy.name} value={fy.name} style={{ color: '#0f172a' }}>
                    {fy.name}
                  </option>
                ))}
              </select>
            </span>
            {settings?.phone && (
              <>
                <span className="dt-hide-on-mobile" style={{ opacity: 0.35 }}>|</span>
                <a
                  href={`tel:${settings.phone}`}
                  className="dt-hide-on-mobile"
                  style={{ color: '#ffffff', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.28rem', fontWeight: 500 }}
                >
                  <Phone size={12} /> {settings.phone}
                </a>
              </>
            )}
          </div>

          <div className="dt-pub-utility-actions">
            {isPathAllowed('/recruitment') && (
              <NavLink
                to="/recruitment"
                className="dt-hide-on-mobile"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? GOV.crimson : 'rgba(255,255,255,0.14)',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.38)',
                  borderRadius: '4px',
                  padding: '2px 8px',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.32rem',
                  whiteSpace: 'nowrap',
                })}
                title="पालिका करार तथा पदपूर्ति अनलाइन दरखास्त (e-Recruit)"
              >
                <span>अनलाइन दरखास्त</span>
                {openVacancies.length > 0 && (
                  <span
                    style={{
                      backgroundColor: GOV.crimson,
                      color: '#ffffff',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '0 5px',
                      borderRadius: '999px',
                      lineHeight: 1.4,
                    }}
                  >
                    खुला
                  </span>
                )}
              </NavLink>
            )}
            <div
              className="dt-hide-on-mobile"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '2px',
                border: '1px solid rgba(255,255,255,0.35)',
                borderRadius: '999px',
                padding: '1px 3px',
              }}
              role="group"
              aria-label="अक्षरको आकार परिवर्तन गर्नुहोस्"
              title={`हालको अक्षर आकार: ${fontScale}%`}
            >
              <button
                type="button"
                onClick={() => setFontScale((s) => Math.max(80, s - 10))}
                disabled={fontScale <= 80}
                style={{
                  background: fontScale < 100 ? 'rgba(255,255,255,0.28)' : 'transparent',
                  border: 'none',
                  borderRadius: '999px',
                  color: '#fff',
                  cursor: fontScale <= 80 ? 'not-allowed' : 'pointer',
                  opacity: fontScale <= 80 ? 0.45 : 1,
                  fontSize: '12px',
                  fontWeight: 600,
                  padding: '1px 6px',
                }}
                title="अक्षर सानो बनाउनुहोस् (Smaller Text)"
              >
                अ-
              </button>
              <button
                type="button"
                onClick={() => setFontScale(100)}
                style={{
                  background: fontScale === 100 ? 'rgba(255,255,255,0.24)' : 'transparent',
                  border: 'none',
                  borderRadius: '999px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 600,
                  padding: '1px 6px',
                }}
                title="सामान्य अक्षर आकार (100% Reset)"
              >
                अ{fontScale !== 100 ? ` (${fontScale}%)` : ''}
              </button>
              <button
                type="button"
                onClick={() => setFontScale((s) => Math.min(130, s + 10))}
                disabled={fontScale >= 130}
                style={{
                  background: fontScale > 100 ? 'rgba(255,255,255,0.28)' : 'transparent',
                  border: 'none',
                  borderRadius: '999px',
                  color: '#fff',
                  cursor: fontScale >= 130 ? 'not-allowed' : 'pointer',
                  opacity: fontScale >= 130 ? 0.45 : 1,
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '1px 6px',
                }}
                title="अक्षर ठूलो बनाउनुहोस् (Larger Text)"
              >
                अ+
              </button>
            </div>
            <Link
              to="/citizen-portal"
              style={{
                color: '#ffffff',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '2px 8px',
                borderRadius: '4px',
                border: '1px solid rgba(255,255,255,0.38)',
                fontWeight: 600,
                whiteSpace: 'nowrap',
              }}
              title="Google Account वा छोटकरी विवरणबाट नागरिक पोर्टल सक्रिय गर्नुहोस्"
            >
              <UserCheck size={12} />
              <span>नागरिक पोर्टल</span>
            </Link>
            <Link
              to="/badapatra"
              className="dt-hide-on-mobile"
              style={{ color: '#e2e8f0', textDecoration: 'none', padding: '2px 6px', fontWeight: 500 }}
            >
              नागरिक बडापत्र
            </Link>
            {isPathAllowed('/pwa') && (
              <Link
                to="/pwa"
                className="dt-hide-on-mobile"
                style={{ color: '#e2e8f0', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '2px 6px', fontWeight: 500 }}
              >
                <Smartphone size={12} /> नागरिक एप
              </Link>
            )}
            {isAuthenticated && user ? (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Link
                  to={user.role?.startsWith('public_') ? '/citizen-portal' : '/app'}
                  style={{
                    backgroundColor: '#ffffff',
                    color: GOV.navy,
                    textDecoration: 'none',
                    padding: '2px 9px',
                    borderRadius: '4px',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  {user.role?.startsWith('public_') ? (
                    <>
                      <UserCheck size={12} /> {user.fullName?.split(' ')[0] || 'मेरो पोर्टल'}
                    </>
                  ) : (
                    <>
                      <Shield size={12} /> कार्यालय पोर्टल
                    </>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    window.location.href = '/';
                  }}
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(255,255,255,0.35)',
                    color: '#ffffff',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    fontSize: '0.72rem',
                  }}
                  title="लगआउट"
                >
                  <LogOut size={12} />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                style={{
                  backgroundColor: '#ffffff',
                  color: GOV.navy,
                  textDecoration: 'none',
                  padding: '2px 10px',
                  borderRadius: '4px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <User size={12} /> कर्मचारी लगइन
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ── TIER 2: DISTINCTIVE OFFICIAL INTEGRATED SYSTEM MASTHEAD ──────────── */}
      <div className="dt-pub-masthead">
        <div className="gov-container dt-pub-masthead-inner">
          {/* Left: Nepal Official Emblem (निशान छाप) & Distinctive Headline */}
          <Link to="/" className="dt-pub-brand-link">
            <img
              src={settings?.emblem_url || '/emblem-of-nepal.png'}
              alt="नेपाल सरकारको निशान छाप"
              className="dt-pub-emblem-img"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/emblem-of-nepal.png';
              }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.22, minWidth: 0 }}>
              <span className="dt-pub-province-text" style={{ fontSize: '0.8rem', fontWeight: 600, color: GOV.crimson }}>
                {provinceText}
              </span>
              <span className="dt-pub-palika-title" style={{ fontSize: 'clamp(1.12rem, 2.2vw, 1.72rem)', fontWeight: 700, color: GOV.navy, letterSpacing: '-0.01em' }}>
                {palikaName}
              </span>
              <span className="dt-pub-office-sub" style={{ fontSize: '0.82rem', fontWeight: 500, color: '#334155' }}>
                {officeTitle} • {locationText}
              </span>
            </div>
          </Link>

          {/* Right: Distinct Digital Twin System Card + Palika Logo */}
          <div className="dt-pub-slogan-cluster">
            <div className="dt-pub-slogan-card">
              <div style={{ fontSize: '0.94rem', fontWeight: 700, color: GOV.navy, lineHeight: 1.3 }}>
                एकीकृत डिजिटल ट्विन तथा नागरिक सेवा पोर्टल
              </div>
              <div style={{ fontSize: '0.76rem', fontWeight: 500, color: '#475569', marginTop: '2px' }}>
                ई-सिफारिस • योजना र बजेट • ३D/GIS नक्सा • खुला तथ्याङ्क
              </div>
            </div>
            <img
              src={settings?.logo_url || '/panchpokhari-logo.png'}
              alt={palikaName}
              style={{ width: '60px', height: '60px', objectFit: 'contain', flexShrink: 0, borderRadius: '50%' }}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/panchpokhari-logo.png';
              }}
            />
          </div>
        </div>
      </div>

      {/* ── TIER 3: STICKY GOVERNMENT HORIZONTAL NAVIGATION BAR ──────────────── */}
      <nav className="dt-pub-nav" aria-label="सार्वजनिक मुख्य नेभिगेसन">
        <div className="gov-container dt-pub-nav-inner">
          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="gov-mobile-toggle"
            aria-expanded={mobileMenuOpen}
            aria-controls="gov-public-mobile-drawer"
            aria-label={mobileMenuOpen ? 'मेनु बन्द गर्नुहोस्' : 'मेनु खोल्नुहोस्'}
            style={{
              background: 'none',
              border: '1px solid rgba(255,255,255,0.25)',
              color: '#ffffff',
              borderRadius: '6px',
              padding: '0.32rem 0.7rem',
              cursor: 'pointer',
              alignItems: 'center',
              gap: '0.35rem',
              fontWeight: 700,
              fontSize: '0.84rem',
              minHeight: '40px',
            }}
          >
            {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />} मेनु
          </button>

          {/* Desktop Horizontal Navigation (Always Single Line) */}
          <div className="gov-desktop-nav dt-pub-nav-links">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `dt-pub-nav-link${isActive ? ' is-active' : ''}`}
            >
              गृहपृष्ठ
            </NavLink>

            {/* Dropdown: तथ्याङ्क र प्रोफाइल */}
            <div style={{ position: 'relative' }} onMouseEnter={() => setActiveDropdown('profile')} onMouseLeave={() => setActiveDropdown(null)}>
              <button
                type="button"
                className="dt-pub-nav-link"
                aria-haspopup="true"
                aria-expanded={activeDropdown === 'profile'}
                onClick={() => setActiveDropdown(activeDropdown === 'profile' ? null : 'profile')}
              >
                तथ्याङ्क र प्रोफाइल <ChevronDown size={13} />
              </button>
              {activeDropdown === 'profile' && (
                <div style={{ position: 'absolute', top: '100%', left: 0, width: '260px', backgroundColor: '#ffffff', color: '#0f172a', boxShadow: '0 10px 25px rgba(0,0,0,0.16)', borderRadius: '0 0 8px 8px', borderTop: `3px solid ${GOV.crimson}`, zIndex: 200, padding: '0.4rem 0' }}>
                  {[
                    { to: '/profile', label: 'पालिका परिचय र प्रोफाइल' },
                    { to: '/public-report', label: 'एक-पृष्ठ समग्र प्रतिवेदन (One-Pager)' },
                    { to: '/civic-feed', label: 'नागरिक चौतारी तथा सामाजिक संवाद' },
                    { to: '/verified-citizens', label: 'सार्वजनिक नागरिक लगत (Verified Citizens)' },
                    { to: '/verify-house', label: 'डिजिटल घर नम्बर जाँच (QR)' },
                    { to: '/demographics/analytics', label: 'जनसांख्यिकी तथा सर्भे विश्लेषण' },
                  ].filter((item) => isPathAllowed(item.to)).map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setActiveDropdown(null)}
                      style={{ display: 'block', padding: '0.48rem 0.9rem', fontSize: '0.82rem', fontWeight: 600, color: '#1e293b', textDecoration: 'none' }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#eff6ff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Dropdown: वडा विवरण */}
            <div style={{ position: 'relative' }} onMouseEnter={() => setActiveDropdown('wards')} onMouseLeave={() => setActiveDropdown(null)}>
              <button
                type="button"
                className="dt-pub-nav-link"
                aria-haspopup="true"
                aria-expanded={activeDropdown === 'wards'}
                onClick={() => setActiveDropdown(activeDropdown === 'wards' ? null : 'wards')}
              >
                वडा ({wardsList.length}) <ChevronDown size={13} />
              </button>
              {activeDropdown === 'wards' && (
                <div style={{ position: 'absolute', top: '100%', left: 0, width: '280px', maxHeight: '360px', overflowY: 'auto', backgroundColor: '#ffffff', color: '#0f172a', boxShadow: '0 10px 25px rgba(0,0,0,0.16)', borderRadius: '0 0 8px 8px', borderTop: `3px solid ${GOV.crimson}`, zIndex: 200, padding: '0.4rem 0' }}>
                  {wardsList.map((w) => (
                    <Link
                      key={w.wardNo}
                      to={`/facilities/ward_office/w_${w.wardNo}`}
                      onClick={() => setActiveDropdown(null)}
                      style={{ display: 'block', padding: '0.48rem 0.9rem', fontSize: '0.81rem', fontWeight: 600, color: '#1e293b', textDecoration: 'none', borderBottom: '1px solid #f1f5f9' }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#eff6ff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <div>{w.name}</div>
                      {(w.chairperson || w.phone) && (
                        <div style={{ fontSize: '0.7rem', fontWeight: 500, color: '#64748b', marginTop: '1px' }}>
                          {w.chairperson}{w.chairperson && w.phone ? ' • ' : ''}{w.phone}
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Dropdown: नागरिक सेवा */}
            <div style={{ position: 'relative' }} onMouseEnter={() => setActiveDropdown('services')} onMouseLeave={() => setActiveDropdown(null)}>
              <button
                type="button"
                className="dt-pub-nav-link"
                aria-haspopup="true"
                aria-expanded={activeDropdown === 'services'}
                onClick={() => setActiveDropdown(activeDropdown === 'services' ? null : 'services')}
              >
                नागरिक सेवा <ChevronDown size={13} />
              </button>
              {activeDropdown === 'services' && (
                <div style={{ position: 'absolute', top: '100%', left: 0, width: '250px', backgroundColor: '#ffffff', color: '#0f172a', boxShadow: '0 10px 25px rgba(0,0,0,0.16)', borderRadius: '0 0 8px 8px', borderTop: `3px solid ${GOV.crimson}`, zIndex: 200, padding: '0.4rem 0' }}>
                  {[
                    { to: '/citizen-portal', label: 'नागरिक पोर्टल (Google / छोटकरी दर्ता)', highlight: true },
                    { to: '/recruitment', label: 'अनलाइन दरखास्त (e-Recruit)', highlight: true },
                    { to: '/citizen-services', label: 'अनलाइन ई-सिफारिस (e-Sifarish)' },
                    { to: '/badapatra', label: 'डिजिटल नागरिक बडापत्र' },
                    { to: '/business-registration', label: 'व्यवसाय दर्ता तथा इजाजत' },
                    { to: '/ebps', label: 'घर-नक्सा पास प्रणाली (e-BPS)' },
                    { to: '/revenue', label: 'स्थानीय कर तथा राजस्व (e-Tax)' },
                  ].filter((item) => isPathAllowed(item.to)).map((item: any) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setActiveDropdown(null)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px',
                        padding: '0.48rem 0.9rem',
                        fontSize: '0.82rem',
                        fontWeight: item.highlight ? 800 : 600,
                        color: item.highlight ? '#b45309' : '#1e293b',
                        backgroundColor: item.highlight ? '#fffbeb' : 'transparent',
                        textDecoration: 'none',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = item.highlight ? '#fef3c7' : '#eff6ff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = item.highlight ? '#fffbeb' : 'transparent'; }}
                    >
                      <span>{item.label}</span>
                      {item.highlight && (
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, backgroundColor: item.to === '/citizen-portal' ? '#047857' : GOV.crimson, color: '#fff', padding: '1px 6px', borderRadius: '999px' }}>
                          {item.to === '/citizen-portal'
                            ? 'सक्रिय'
                            : openVacancies.length > 0
                            ? `${openVacancies.length} खुला`
                            : 'e-Recruit'}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {isPathAllowed('/projects') && (
              <NavLink
                to="/projects"
                className={({ isActive }) => `dt-pub-nav-link${isActive ? ' is-active' : ''}`}
              >
                योजना तथा बजेट
              </NavLink>
            )}

            {isRestrictedPackage && (
              <>
                <NavLink
                  to="/ai-assistant"
                  className={({ isActive }) => `dt-pub-nav-link${isActive ? ' is-active' : ''}`}
                >
                  AI सहायक
                </NavLink>
                <NavLink
                  to="/progress-reports"
                  className={({ isActive }) => `dt-pub-nav-link${isActive ? ' is-active' : ''}`}
                >
                  प्रगति / RTI
                </NavLink>
                <NavLink
                  to="/civic-feed"
                  className={({ isActive }) => `dt-pub-nav-link${isActive ? ' is-active' : ''}`}
                >
                  नागरिक चौतारी
                </NavLink>
              </>
            )}

            {isPathAllowed('/notices') && (
              <NavLink
                to="/notices"
                className={({ isActive }) => `dt-pub-nav-link${isActive ? ' is-active' : ''}`}
              >
                सूचना/समाचार
              </NavLink>
            )}

            {isPathAllowed('/gis-map') && (
              <NavLink
                to="/gis-map"
                className={({ isActive }) => `dt-pub-nav-link${isActive ? ' is-active' : ''}`}
              >
                GIS नक्सा
              </NavLink>
            )}

            {isPathAllowed('/open-data') && (
              <NavLink
                to="/open-data"
                className={({ isActive }) => `dt-pub-nav-link${isActive ? ' is-active' : ''}`}
              >
                खुला तथ्याङ्क
              </NavLink>
            )}

            {isPathAllowed('/complaints') && (
              <NavLink
                to="/complaints"
                className={({ isActive }) => `dt-pub-nav-link${isActive ? ' is-active' : ''}`}
              >
                गुनासो/सम्पर्क
              </NavLink>
            )}
          </div>

          {/* Right: Inline Navbar Search + Mega Menu Toggle */}
          <div className="dt-pub-search-cluster">
            <form onSubmit={handleSearchSubmit} className="dt-pub-nav-search-form" role="search" aria-label="पोर्टल खोज">
              <input
                type="text"
                className="dt-pub-nav-search-input"
                aria-label="खोज्नुहोस्"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="खोज्नुहोस्..."
              />
              <button type="submit" className="dt-pub-nav-search-btn" aria-label="खोज्नुहोस्">
                <Search size={15} />
              </button>
            </form>

            <button
              type="button"
              aria-expanded={megaMenuOpen}
              aria-controls="gov-public-mega-menu"
              onClick={() => setMegaMenuOpen((v) => !v)}
              style={{
                backgroundColor: megaMenuOpen ? GOV.crimson : 'transparent',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.65)',
                borderRadius: '6px',
                padding: '0.32rem 0.78rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.38rem',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <LayoutGrid size={14} />
              <span>सबै डिजिटल सेवाहरू</span>
              <ChevronDown size={13} style={{ transform: megaMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
            </button>
          </div>
        </div>

        {/* Mega Menu Drawer */}
        {megaMenuOpen && (
          <div id="gov-public-mega-menu" style={{ backgroundColor: '#ffffff', color: '#0f172a', borderTop: `3px solid ${GOV.crimson}`, boxShadow: '0 16px 36px rgba(0,0,0,0.2)', padding: '1.25rem', zIndex: 250 }}>
            <div className="gov-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
              {MEGA_MENU_GROUPS.map((grp) => ({
                ...grp,
                items: grp.items.filter((it) => isPathAllowed(it.to)),
              }))
                .filter((grp) => grp.items.length > 0)
                .map((grp) => (
                <div key={grp.title}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: grp.color, borderBottom: `2px solid ${grp.color}25`, paddingBottom: '0.4rem', marginBottom: '0.6rem' }}>
                    {grp.title}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {grp.items.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMegaMenuOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          fontSize: '0.81rem',
                          fontWeight: (item as any).highlight ? 800 : 600,
                          color: (item as any).highlight ? '#b45309' : '#334155',
                          backgroundColor: (item as any).highlight ? '#fffbeb' : 'transparent',
                          textDecoration: 'none',
                          padding: '0.28rem 0.45rem',
                          borderRadius: '5px',
                          border: (item as any).highlight ? '1px solid #fde68a' : 'none',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.color = grp.color; }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = (item as any).highlight ? '#fffbeb' : 'transparent';
                          e.currentTarget.style.color = (item as any).highlight ? '#b45309' : '#334155';
                        }}
                      >
                        <span style={{ color: (item as any).highlight ? '#d97706' : grp.color }}>{item.icon}</span>
                        <span>{item.label}</span>
                        {(item as any).highlight && (
                          <span style={{ marginLeft: 'auto', fontSize: '0.75rem', fontWeight: 800, backgroundColor: GOV.crimson, color: '#fff', padding: '1px 6px', borderRadius: '999px' }}>
                            खुला
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mobile Slide-In Drawer */}
        {mobileMenuOpen && (
          <>
            <div
              className="dt-pub-mobile-backdrop"
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div
              id="gov-public-mobile-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="मोबाइल नेभिगेसन मेनु"
              className="dt-pub-mobile-drawer"
            >
              <div className="dt-pub-mobile-drawer-header">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {palikaName}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#bfdbfe' }}>
                    डिजिटल नागरिक पोर्टल मेनु
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="मेनु बन्द गर्नुहोस्"
                  style={{
                    background: 'rgba(255,255,255,0.14)',
                    border: '1px solid rgba(255,255,255,0.24)',
                    borderRadius: '6px',
                    color: '#ffffff',
                    width: '32px',
                    height: '32px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="dt-pub-mobile-drawer-body">
                {[
                  { to: '/', label: 'गृहपृष्ठ' },
                  { to: '/citizen-portal', label: 'नागरिक पोर्टल (Google / छोटकरी दर्ता)', highlight: true },
                  { to: '/recruitment', label: 'अनलाइन दरखास्त (e-Recruit)', highlight: true },
                  { to: '/profile', label: 'परिचय र प्रोफाइल' },
                  { to: '/civic-feed', label: 'नागरिक चौतारी तथा सामाजिक संवाद' },
                  { to: '/verified-citizens', label: 'सार्वजनिक नागरिक लगत (Verified Citizens)' },
                  { to: '/citizen-services', label: 'अनलाइन ई-सिफारिस' },
                  { to: '/badapatra', label: 'डिजिटल नागरिक बडापत्र' },
                  { to: '/projects', label: 'योजना तथा बजेट' },
                  { to: '/notices', label: 'सूचना तथा समाचार' },
                  { to: '/gis-map', label: 'GIS नक्सा ट्विन' },
                  { to: '/revenue', label: 'राजस्व र कर (e-Tax)' },
                  { to: '/open-data', label: 'खुला तथ्याङ्क' },
                  { to: '/complaints', label: 'गुनासो र सम्पर्क' },
                ]
                  .filter((m) => m.to === '/' || isPathAllowed(m.to))
                  .map((m: any) => (
                    <Link
                      key={m.to}
                      to={m.to}
                      onClick={() => setMobileMenuOpen(false)}
                      style={{
                        color: m.highlight ? '#0f172a' : '#ffffff',
                        backgroundColor: m.highlight ? '#fde047' : 'transparent',
                        borderRadius: m.highlight ? '6px' : 0,
                        textDecoration: 'none',
                        padding: '0.52rem 0.65rem',
                        fontSize: '0.88rem',
                        fontWeight: m.highlight ? 800 : 600,
                        borderBottom: m.highlight ? 'none' : '1px solid rgba(255,255,255,0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span>{m.label}</span>
                      {m.highlight && (
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, backgroundColor: m.to === '/citizen-portal' ? '#047857' : GOV.crimson, color: '#fff', padding: '1px 7px', borderRadius: '999px' }}>
                          {m.to === '/citizen-portal' ? 'सक्रिय' : 'खुला'}
                        </span>
                      )}
                    </Link>
                  ))}

                {/* Mobile Ward Directory Accordion */}
                <details style={{ marginTop: '0.45rem', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: '8px', padding: '0.4rem 0.65rem' }}>
                  <summary style={{ cursor: 'pointer', fontSize: '0.84rem', fontWeight: 700, color: '#fde68a' }}>
                    वडा कार्यालयहरू ({wardsList.length})
                  </summary>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.45rem' }}>
                    {wardsList.map((w) => (
                      <Link
                        key={`mob-w-${w.wardNo}`}
                        to={`/facilities/ward_office/w_${w.wardNo}`}
                        onClick={() => setMobileMenuOpen(false)}
                        style={{ color: '#e2e8f0', textDecoration: 'none', fontSize: '0.8rem', padding: '0.32rem 0.25rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}
                      >
                        {w.name}
                      </Link>
                    ))}
                  </div>
                </details>

                {/* Mobile All Digital Modules */}
                {MEGA_MENU_GROUPS.map((grp) => ({
                  ...grp,
                  items: grp.items.filter((it) => isPathAllowed(it.to)),
                }))
                  .filter((grp) => grp.items.length > 0)
                  .map((grp) => (
                    <details key={`mob-grp-${grp.title}`} style={{ marginTop: '0.35rem', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: '8px', padding: '0.4rem 0.65rem' }}>
                      <summary style={{ cursor: 'pointer', fontSize: '0.82rem', fontWeight: 700, color: '#bfdbfe' }}>
                        {grp.title}
                      </summary>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.45rem' }}>
                        {grp.items.map((item) => (
                          <Link
                            key={`mob-mega-${item.to}`}
                            to={item.to}
                            onClick={() => setMobileMenuOpen(false)}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#f8fafc', textDecoration: 'none', fontSize: '0.8rem', padding: '0.32rem 0.25rem' }}
                          >
                            {item.icon}
                            <span>{item.label}</span>
                          </Link>
                        ))}
                      </div>
                    </details>
                  ))}
              </div>
            </div>
          </>
        )}
      </nav>
    </div>
  );
};

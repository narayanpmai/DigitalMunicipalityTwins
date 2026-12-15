import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTenant } from '../../context/TenantContext';
import { useAuth } from '../../context/AuthContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { api, isPanchpokhariTenant } from '../../api/client';
import { adminNavSections } from './Sidebar';
import {
  Search,
  Bell,
  ExternalLink,
  LogOut,
  HelpCircle,
  ChevronDown,
  Calendar,
  Shield,
  User,
  Building2,
  Briefcase,
  Coins,
  Landmark,
  Mail,
} from 'lucide-react';
import { adToBs } from '../../utils/nepaliCalendar';

// ── Navbar Design Tokens (Nepal Government Official Standards) ──────
const N = {
  bg: '#ffffff',
  border: '#e2e8f0',
  text: '#0f172a',
  textMuted: '#475569',
  primary: '#2460B9',
  primaryLight: '#EBF3FE',
  height: '68px',
};

interface NavbarProps {
  isPublic?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ isPublic = false }) => {
  const { settings, tenantId } = useTenant();
  const { user, logout } = useAuth();
  const { fiscalYears, activeFiscalYear, setActiveFiscalYear } = useFiscalYear();
  const navigate = useNavigate();
  const location = useLocation();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [portalMenuOpen, setPortalMenuOpen] = useState(false);
  const portalMenuRef = useRef<HTMLDivElement>(null);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdOpen, setCmdOpen] = useState(false);
  const cmdRef = useRef<HTMLDivElement>(null);
  const cmdInputRef = useRef<HTMLInputElement>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // Palika name
  let tenantPalikaName = settings?.palika_name;
  if (!tenantPalikaName) {
    try {
      const storedTenants = JSON.parse(localStorage.getItem('p5_tenants_list') || '[]');
      const match = storedTenants.find((t: any) => t.id === tenantId || t.code === tenantId);
      if (match && match.name) tenantPalikaName = match.name;
    } catch (e) {}
  }
  const palikaName = tenantPalikaName || (isPanchpokhariTenant(tenantId) ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह डिजिटल प्रणाली');
  const isGaushalaTenant = tenantId === 'gaushala' || tenantId === 'gaushalamun' || palikaName.includes('गौशाला');
  const isKhadadeviTenant = tenantId === 'khadadevi' || tenantId === 'khandadevi' || palikaName.includes('खाँडादेवी');
  const isBenighatTenant = tenantId === 'benighatrorang' || palikaName.includes('बेनिघाट');
  const isGalchhiTenant = tenantId === 'galchhi' || palikaName.includes('गल्छी');
  const isMelamchiTenant = tenantId === 'melamchi' || palikaName.includes('मेलम्ची');
  const slogan = (settings?.slogan && settings.slogan !== 'आधुनिक, सुशासनयुक्त र समृद्ध पालिका') 
    ? settings.slogan 
    : (isGaushalaTenant 
        ? 'कृषि, उद्योग र समृद्धिको सहर: हाम्रो गौशाला नगर' 
        : (isKhadadeviTenant 
            ? 'सुन्दर, सभ्य र समृद्ध खाँडादेवी !!!' 
            : (isBenighatTenant 
                ? 'कृषि, पर्यटन र पूर्वाधार: समृद्ध बेनीघाट रोराङ्गको आधार' 
                : (isGalchhiTenant
                    ? 'कृषि, पर्यटन र पूर्वाधार: समृद्ध गल्छीको आधार'
                    : (isMelamchiTenant
                        ? 'मेलम्ची नगर समृद्धिको आधार – कृषि, पर्यटन, उद्योग र जलाधार'
                        : (settings?.slogan || 'आधुनिक, सुशासनयुक्त र समृद्ध पालिका'))))));


  // Today's Nepali date
  const todayAD = new Date();
  const todayAdStr = todayAD.toISOString().split('T')[0];
  const nepaliDateStr = (() => {
    try {
      return adToBs(todayAdStr);
    } catch {
      return null;
    }
  })();
  const nepaliParts = nepaliDateStr ? nepaliDateStr.split('-') : null;

  // Command search results across all Admin modules
  const allModules = useMemo(() => {
    return adminNavSections.flatMap((sec) =>
      sec.items
        .filter((it) => !it.comingSoon)
        .map((it) => ({ ...it, section: sec.title }))
    );
  }, []);

  const searchResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return allModules.slice(0, 8);
    return allModules
      .filter(
        (m) =>
          m.label.toLowerCase().includes(q) ||
          m.path.toLowerCase().includes(q) ||
          m.section.toLowerCase().includes(q) ||
          (m.badge || '').toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [cmdQuery, allModules]);

  // Live Individual Circular Inbox Summary for Profile Dropdown
  const { data: myInboxSummary } = useQuery<any>({
    queryKey: ['circular-my-inbox', 'navbar-summary', tenantId, user?.id],
    enabled: !!user,
    staleTime: 60 * 1000,
    queryFn: () => api.get('/circulars/my-inbox').then((r: any) => r?.data || r).catch(() => null),
  });
  const unreadInboxCount: number = myInboxSummary?.summary?.unreadCount || 0;
  const recentInboxItems: any[] = Array.isArray(myInboxSummary?.items) ? myInboxSummary.items.slice(0, 3) : [];

  // Live Pending Work Queue notifications for Staff (role-aware so background polling avoids false 403s)
  const { data: pendingAlerts = [] } = useQuery<any[]>({
    queryKey: ['admin-navbar-alerts', tenantId, user?.id, user?.role],
    enabled: !isPublic && !!user,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const role = user?.role || '';
      const canAccessEoffice = ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer', 'accountant', 'engineer', 'revenue_officer'].includes(role);
      const canAccessPermits = ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer', 'engineer'].includes(role);
      const safe = (p: string) =>
        api
          .get(p, { headers: { 'X-Suppress-Forbidden-Toast': '1' } })
          .then((r: any) => (Array.isArray(r) ? r : r?.data || r?.items || []))
          .catch(() => []);
      const [complaints, permits, tippani, myInbox] = await Promise.all([
        safe('/complaints'),
        canAccessPermits ? safe('/building-permits') : Promise.resolve([]),
        canAccessEoffice ? safe('/e-office/tippani/') : Promise.resolve([]),
        api
          .get('/circulars/my-inbox', { headers: { 'X-Suppress-Forbidden-Toast': '1' } })
          .then((r: any) => r?.data || r)
          .catch(() => null),
      ]);
      const alerts: { label: string; sub: string; path: string; color: string }[] = [];
      const unreadCirc = myInbox?.summary?.unreadCount || 0;
      if (unreadCirc > 0) {
        alerts.push({
          label: `${unreadCirc} वटा व्यक्तिगत परिपत्र पढ्न बाँकी`,
          sub: 'मेरो परिपत्र इनबक्स',
          path: '/app/circulars?tab=my-inbox',
          color: '#003893',
        });
      }
      const pComp = complaints.filter((c: any) => (c.status || '').toLowerCase() === 'pending').length;
      if (pComp > 0) alerts.push({ label: `${pComp} वटा नागरिक गुनासो सुनुवाई बाँकी`, sub: 'गुनासो व्यवस्थापन', path: '/app/complaints', color: '#dc2626' });
      const pPerm = permits.filter((b: any) => ['pending', 'submitted', 'verification'].includes((b.status || '').toLowerCase())).length;
      if (pPerm > 0) alerts.push({ label: `${pPerm} वटा नक्सा पास (e-BPS) फाइल प्रक्रियामा`, sub: 'भवन अनुमति शाखा', path: '/app/ebps-admin', color: '#d97706' });
      const pTip = tippani.filter((t: any) => ['pending', 'in_review', 'submitted', 'पेन्डिङ'].includes((t.status || '').toLowerCase())).length;
      if (pTip > 0) alerts.push({ label: `${pTip} वटा ई-अफिस टिप्पणी स्वीकृति बाँकी`, sub: 'एकीकृत ई-अफिस', path: '/app/e-office', color: '#0284c7' });
      return alerts;
    },
  });

  // Close dropdown on outside click & Ctrl+K shortcut
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (portalMenuRef.current && !portalMenuRef.current.contains(e.target as Node)) {
        setPortalMenuOpen(false);
      }
      if (cmdRef.current && !cmdRef.current.contains(e.target as Node)) {
        setCmdOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        cmdInputRef.current?.focus();
        setCmdOpen(true);
      }
    };
    document.addEventListener('mousedown', handleClick);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    setCmdOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    window.location.href = '/';
  };

  // Role display
  const roleLabel: Record<string, string> = {
    super_admin: 'सुपर एडमिन',
    admin: 'पालिका एडमिन',
    cao: 'प्रमुख प्रशासकीय',
    planning_officer: 'योजना अधिकृत',
    revenue_officer: 'राजस्व अधिकृत',
    ward_user: 'वडा सचिव',
    it_admin: 'IT अधिकृत',
    disaster_officer: 'विपद् अधिकृत',
  };
  const roleColor: Record<string, string> = {
    super_admin: '#dc2626',
    admin: '#2563eb',
    cao: '#7c3aed',
    it_admin: '#4f46e5',
    ward_user: '#0891b2',
  };

  const userRole = user?.role || 'admin';
  const roleBadgeColor = roleColor[userRole] || '#0284c7';
  const roleBadgeLabel = roleLabel[userRole] || userRole.toUpperCase();

  return (
    <header
      style={{
        height: N.height,
        backgroundColor: N.bg,
        borderBottom: `1px solid ${N.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 1.25rem',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        gap: '1rem',
      }}
    >
      {/* ── Left: Palika Official Identity (Palika Logo Only) ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
        {/* Palika Official Logo Only */}
        {settings?.logo_url ? (
          <img
            src={settings.logo_url}
            alt="पालिका लोगो"
            style={{ width: '44px', height: '44px', objectFit: 'contain' }}
          />
        ) : (
          <img
            src="/emblem-of-nepal.png"
            alt="पालिका लोगो"
            style={{ width: '44px', height: '44px', objectFit: 'contain' }}
          />
        )}

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#dc2626', letterSpacing: '0.02em', lineHeight: 1.15 }}>
            {settings?.province_name || `स्थानीय सरकार • ${settings?.province || (isGaushalaTenant ? 'मधेश प्रदेश' : 'बागमती प्रदेश')}`}
          </div>
          <div style={{ fontWeight: 800, fontSize: '1.02rem', color: '#0f172a', lineHeight: 1.25, letterSpacing: '-0.01em' }}>
            {palikaName}
          </div>
          <div className="dt-hide-on-mobile" style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 600, lineHeight: 1.2 }}>
            {palikaName.includes('गाउँपालिका') ? 'गाउँकार्यपालिकाको कार्यालय' : 'नगरकार्यपालिकाको कार्यालय'} • {slogan}
          </div>
        </div>
      </div>

      {/* ── Center: Live Command Search + Date ───────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, maxWidth: '540px' }}>
        {/* Command Search */}
        <div ref={cmdRef} style={{ position: 'relative', flex: 1 }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: cmdOpen ? '#003893' : N.textMuted,
            }}
          />
          <input
            ref={cmdInputRef}
            type="text"
            value={cmdQuery}
            onFocus={() => setCmdOpen(true)}
            onChange={(e) => {
              setCmdQuery(e.target.value);
              setCmdOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchResults.length > 0) {
                e.preventDefault();
                navigate(searchResults[0].path);
                setCmdQuery('');
                setCmdOpen(false);
              } else if (e.key === 'Escape') {
                setCmdOpen(false);
              }
            }}
            placeholder="मोड्युल वा सेवा खोज्नुहोस्..."
            style={{
              width: '100%',
              padding: '0.45rem 3.8rem 0.45rem 2rem',
              border: `1.5px solid ${cmdOpen ? '#003893' : N.border}`,
              borderRadius: '8px',
              fontSize: '0.82rem',
              color: N.text,
              backgroundColor: cmdOpen ? '#ffffff' : '#f8fafc',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          <span
            className="dt-hide-on-mobile"
            style={{
              position: 'absolute',
              right: '8px',
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: '0.64rem',
              fontWeight: 700,
              color: '#64748b',
              backgroundColor: '#e2e8f0',
              padding: '1px 5px',
              borderRadius: '4px',
              pointerEvents: 'none',
            }}
          >
            Ctrl+K
          </span>

          {cmdOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                backgroundColor: '#ffffff',
                border: `1px solid ${N.border}`,
                borderTop: '3px solid #003893',
                borderRadius: '10px',
                boxShadow: '0 14px 32px rgba(15,23,42,0.16)',
                zIndex: 260,
                maxHeight: '340px',
                overflowY: 'auto',
                padding: '0.35rem',
              }}
            >
              {searchResults.length > 0 ? (
                searchResults.map((m) => (
                  <button
                    key={m.path}
                    type="button"
                    onClick={() => {
                      navigate(m.path);
                      setCmdQuery('');
                      setCmdOpen(false);
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.5rem 0.65rem',
                      border: 'none',
                      backgroundColor: 'transparent',
                      borderRadius: '7px',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#eff6ff'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                  >
                    <span style={{ flexShrink: 0 }}>{m.icon}</span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>{m.label}</div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{m.section}</div>
                    </div>
                  </button>
                ))
              ) : (
                <div style={{ padding: '0.9rem', textAlign: 'center', fontSize: '0.8rem', color: '#64748b' }}>
                  कुनै मेल खाने मोड्युल भेटिएन।
                </div>
              )}
            </div>
          )}
        </div>

        {/* Nepali Date Badge */}
        {nepaliParts && (
          <div
            className="dt-hide-on-mobile"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '0.35rem 0.75rem',
              backgroundColor: '#f0f9ff',
              border: '1px solid #bae6fd',
              borderRadius: '8px',
              fontSize: '0.775rem',
              color: '#0369a1',
              fontWeight: 600,
              flexShrink: 0,
              whiteSpace: 'nowrap',
            }}
          >
            <Calendar size={13} />
            <span>वि.सं. {nepaliParts[0]}/{nepaliParts[1]}/{nepaliParts[2]}</span>
          </div>
        )}

        {/* Global Fiscal Year (आर्थिक वर्ष) Selector */}
        <div
          className="dt-hide-on-mobile"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '0.2rem 0.5rem 0.2rem 0.65rem',
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: '8px',
            fontSize: '0.775rem',
            color: '#15803d',
            fontWeight: 600,
            flexShrink: 0,
            boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
          }}
          title="सक्रिय आर्थिक वर्ष छनोट गर्नुहोस्"
        >
          <Coins size={13} color="#16a34a" />
          <span style={{ whiteSpace: 'nowrap', color: '#166534', fontWeight: 700 }}>आ.व.</span>
          <select
            value={activeFiscalYear}
            onChange={(e) => setActiveFiscalYear(e.target.value)}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              color: '#15803d',
              fontWeight: 700,
              fontSize: '0.775rem',
              outline: 'none',
              cursor: 'pointer',
              padding: '2px 0',
            }}
          >
            {activeFiscalYear && !fiscalYears.some((f) => f.name === activeFiscalYear) && (
              <option value={activeFiscalYear} style={{ color: '#0f172a', fontWeight: 700 }}>
                {activeFiscalYear} (चालू)
              </option>
            )}
            {fiscalYears.map((fy) => {
              const isCurr = fy.name === activeFiscalYear;
              return (
                <option key={fy.id || fy.name} value={fy.name} style={{ color: '#0f172a', fontWeight: isCurr ? 700 : 500 }}>
                  {fy.name} {isCurr ? '(चालू)' : ''}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* ── Right: Actions ──────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>

        {/* Live Pending Actions Bell */}
        <div ref={notifRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            style={{
              width: '36px', height: '36px', borderRadius: '8px',
              backgroundColor: notifOpen ? '#eff6ff' : 'transparent',
              border: `1px solid ${notifOpen ? '#93c5fd' : N.border}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', color: notifOpen ? '#003893' : N.textMuted, position: 'relative',
              transition: 'all 0.15s ease',
            }}
            title="कारबाही बाँकी सूचनाहरू"
          >
            <Bell size={16} />
            {pendingAlerts.length > 0 && (
              <span style={{
                position: 'absolute', top: '-4px', right: '-4px',
                minWidth: '17px', height: '17px', borderRadius: '999px',
                backgroundColor: '#dc2626', color: '#ffffff', border: '2px solid white',
                fontSize: '0.62rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '0 3px',
              }}>
                {pendingAlerts.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                width: '295px',
                backgroundColor: '#ffffff',
                border: `1px solid ${N.border}`,
                borderTop: '3px solid #dc2626',
                borderRadius: '10px',
                boxShadow: '0 14px 32px rgba(15,23,42,0.16)',
                zIndex: 250,
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: '0.65rem 0.9rem', backgroundColor: '#f8fafc', borderBottom: `1px solid ${N.border}`, fontWeight: 800, fontSize: '0.8rem', color: '#003893', display: 'flex', justifyContent: 'space-between' }}>
                <span>कारबाही बाँकी कार्यसूची</span>
                <span style={{ color: '#dc2626' }}>{pendingAlerts.length} विषय</span>
              </div>
              <div style={{ padding: '0.45rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {pendingAlerts.length > 0 ? (
                  pendingAlerts.map((a, idx) => (
                    <Link
                      key={idx}
                      to={a.path}
                      onClick={() => setNotifOpen(false)}
                      style={{
                        display: 'block',
                        padding: '0.55rem 0.7rem',
                        borderRadius: '7px',
                        border: '1px solid #e2e8f0',
                        borderLeft: `3.5px solid ${a.color}`,
                        textDecoration: 'none',
                        backgroundColor: '#fafcff',
                      }}
                    >
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>{a.label}</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>{a.sub} →</div>
                    </Link>
                  ))
                ) : (
                  <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.78rem', color: '#64748b' }}>
                    सबै प्रमुख कार्यसूची अद्यावधिक छन्।
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* FAQ Help */}
        <Link
          to="/faq-help"
          className="dt-hide-on-mobile"
          style={{
            width: '36px', height: '36px', borderRadius: '8px',
            backgroundColor: 'transparent', border: `1px solid ${N.border}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', color: N.textMuted, textDecoration: 'none',
            transition: 'all 0.15s ease',
          }}
          title="मद्दत तथा FAQ"
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#f1f5f9'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
        >
          <HelpCircle size={16} />
        </Link>

        {/* Admin / Public Portal Switcher */}
        {isPublic && (
          <Link
            to="/pwa"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.4rem 0.85rem',
              border: '1.5px solid #38bdf8',
              borderRadius: '8px',
              fontSize: '0.8rem',
              fontWeight: 800,
              color: '#0369a1',
              textDecoration: 'none',
              transition: 'all 0.15s ease',
              backgroundColor: '#f0f9ff',
            }}
            title="नागरिक मोबाइल एप (PWA: अफलाइन बडापत्र र SOS साइरन)"
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = '#e0f2fe';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = '#f0f9ff';
            }}
          >
            <span>📱</span>
            <span>नागरिक एप (PWA)</span>
          </Link>
        )}
        {/* Integrated Digital Portals Dropdown */}
        {isPublic && (
          <div style={{ position: 'relative' }} ref={portalMenuRef}>
            <button
              onClick={() => setPortalMenuOpen(!portalMenuOpen)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.4rem 0.85rem',
                border: '1.5px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#1e293b',
                backgroundColor: portalMenuOpen ? '#f1f5f9' : '#ffffff',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              title="ई-नक्सा, बोलपत्र, राजस्व तथा सहकारी पोर्टलहरू"
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#f8fafc';
                e.currentTarget.style.borderColor = '#94a3b8';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = portalMenuOpen ? '#f1f5f9' : '#ffffff';
                e.currentTarget.style.borderColor = '#cbd5e1';
              }}
            >
              <Building2 size={14} color="#0284c7" />
              <span>ई-सेवा पोर्टलहरू</span>
              <ChevronDown
                size={14}
                style={{
                  color: '#64748b',
                  transform: portalMenuOpen ? 'rotate(180deg)' : 'none',
                  transition: 'transform 0.2s',
                }}
              />
            </button>

            {portalMenuOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  width: '270px',
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  boxShadow: '0 12px 30px rgba(0,0,0,0.12)',
                  zIndex: 250,
                  padding: '0.45rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.25rem',
                }}
              >
                <Link
                  to="/ebps"
                  onClick={() => setPortalMenuOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    color: '#1e293b',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f0fdf4'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  <div style={{ padding: '0.35rem', borderRadius: '6px', backgroundColor: '#e0e7ff', color: '#4338ca' }}>
                    <Building2 size={15} />
                  </div>
                  <div>
                    <div style={{ color: '#0f172a', fontWeight: 700 }}>ई-नक्सा पास (e-BPS)</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>भवन निर्माण अनुमति तथा ड्रइङ</div>
                  </div>
                </Link>

                <Link
                  to="/procurement"
                  onClick={() => setPortalMenuOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    color: '#1e293b',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#eff6ff'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  <div style={{ padding: '0.35rem', borderRadius: '6px', backgroundColor: '#dbeafe', color: '#1d4ed8' }}>
                    <Briefcase size={15} />
                  </div>
                  <div>
                    <div style={{ color: '#0f172a', fontWeight: 700 }}>ई-बोलपत्र (e-Tender)</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>सार्वजनिक खरिद तथा ठेक्का</div>
                  </div>
                </Link>

                <Link
                  to="/revenue"
                  onClick={() => setPortalMenuOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    color: '#1e293b',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f0fdfa'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  <div style={{ padding: '0.35rem', borderRadius: '6px', backgroundColor: '#ccfbf1', color: '#0f766e' }}>
                    <Coins size={15} />
                  </div>
                  <div>
                    <div style={{ color: '#0f172a', fontWeight: 700 }}>डिजिटल राजस्व (e-Tax)</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>सम्पत्ति, व्यवसाय तथा मालपोत कर</div>
                  </div>
                </Link>

                <Link
                  to="/cooperatives"
                  onClick={() => setPortalMenuOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    color: '#1e293b',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f0fdfa'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  <div style={{ padding: '0.35rem', borderRadius: '6px', backgroundColor: '#ccfbf1', color: '#0f766e' }}>
                    <Landmark size={15} />
                  </div>
                  <div>
                    <div style={{ color: '#0f172a', fontWeight: 700 }}>सहकारी प्रतिवेदन (COPOMIS)</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>वित्तीय प्रतिवेदन तथा PEARLS</div>
                  </div>
                </Link>
              </div>
            )}
          </div>
        )}
        {isPublic && user && (
          <Link
            to="/app"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.4rem 0.85rem',
              border: '1px solid #93c5fd',
              borderRadius: '8px',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: '#1d4ed8',
              textDecoration: 'none',
              transition: 'all 0.15s ease',
              backgroundColor: '#eff6ff',
            }}
            title="प्रशासन ड्यासबोर्ड खोल्नुहोस्"
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = '#dbeafe';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = '#eff6ff';
            }}
          >
            <Shield size={14} color="#1d4ed8" />
            <span>प्रशासन ड्यासबोर्ड</span>
          </Link>
        )}
        {!isPublic && (
          <Link
            to="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.4rem 0.85rem',
              border: `1px solid ${N.border}`,
              borderRadius: '8px',
              fontSize: '0.8rem',
              fontWeight: 500,
              color: N.text,
              textDecoration: 'none',
              transition: 'all 0.15s ease',
              backgroundColor: '#f8fafc',
            }}
            title="नागरिक पोर्टल हेर्नुहोस्"
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = '#f1f5f9';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = '#f8fafc';
            }}
          >
            <ExternalLink size={14} color="#0284c7" />
            <span>सार्वजनिक पोर्टल</span>
          </Link>
        )}

        {/* User Menu */}
        {user && (
          <div style={{ position: 'relative' }} ref={menuRef}>
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.4rem 0.75rem 0.4rem 0.5rem',
                backgroundColor: userMenuOpen ? '#f0f9ff' : 'transparent',
                border: `1px solid ${userMenuOpen ? '#bae6fd' : N.border}`,
                borderRadius: '10px', cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              title={`${user.email} (${user.role})`}
            >
              {/* Avatar */}
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <div
                  style={{
                    width: '28px', height: '28px', borderRadius: '8px',
                    background: `linear-gradient(135deg, ${roleBadgeColor}, #0284c7)`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontSize: '0.75rem', fontWeight: 700,
                  }}
                >
                  {(user.fullName || user.email).charAt(0).toUpperCase()}
                </div>
                {unreadInboxCount > 0 && (
                  <span
                    title={`${unreadInboxCount} वटा नयाँ परिपत्र`}
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      right: '-4px',
                      minWidth: '15px',
                      height: '15px',
                      padding: '0 3px',
                      borderRadius: '999px',
                      backgroundColor: '#dc2626',
                      color: '#ffffff',
                      fontSize: '0.62rem',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1.5px solid #ffffff',
                    }}
                  >
                    {unreadInboxCount > 9 ? '9+' : unreadInboxCount}
                  </span>
                )}
              </div>
              {/* Name + Role */}
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: N.text, lineHeight: 1.2 }}>
                  {user.fullName || user.email.split('@')[0]}
                </div>
                <div style={{ fontSize: '0.68rem', color: roleBadgeColor, fontWeight: 600, lineHeight: 1.2 }}>
                  {roleBadgeLabel}
                </div>
              </div>
              <ChevronDown size={14} style={{ color: N.textMuted, transform: userMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>

            {/* Dropdown */}
            {userMenuOpen && (
              <div
                style={{
                  position: 'absolute', top: 'calc(100% + 8px)', right: 0,
                  width: '290px',
                  backgroundColor: '#ffffff',
                  border: `1px solid ${N.border}`,
                  borderRadius: '12px',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                  zIndex: 200,
                  overflow: 'hidden',
                  animation: 'slideDown 0.15s ease',
                }}
              >
                {/* User Info Header */}
                <div style={{ padding: '0.875rem 1rem', borderBottom: `1px solid ${N.border}` }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: N.text }}>
                    {user.fullName || 'Admin User'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: N.textMuted, marginTop: '2px' }}>
                    {user.email}
                  </div>
                  <div
                    style={{
                      display: 'inline-block', marginTop: '6px',
                      padding: '2px 8px', borderRadius: '6px', fontSize: '0.7rem',
                      fontWeight: 700, backgroundColor: `${roleBadgeColor}18`,
                      color: roleBadgeColor,
                    }}
                  >
                    {roleBadgeLabel}
                  </div>
                </div>

                {/* Personal Circular Inbox Inside Profile Menu */}
                <div style={{ padding: '0.5rem', borderBottom: `1px solid ${N.border}`, backgroundColor: '#f8fafc' }}>
                  <Link
                    to="/app/circulars?tab=my-inbox"
                    onClick={() => setUserMenuOpen(false)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem',
                      padding: '0.55rem 0.75rem', borderRadius: '8px',
                      textDecoration: 'none', fontSize: '0.825rem', fontWeight: 700,
                      color: '#003893', backgroundColor: '#e0f2fe',
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#bae6fd'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#e0f2fe'; }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem' }}>
                      <Mail size={15} color="#003893" />
                      <span>मेरो इनबक्स (परिपत्र)</span>
                    </span>
                    <span
                      style={{
                        backgroundColor: unreadInboxCount > 0 ? '#dc2626' : '#0284c7',
                        color: '#ffffff',
                        borderRadius: '999px',
                        padding: '1px 7px',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                      }}
                    >
                      {unreadInboxCount > 0 ? `${unreadInboxCount} नयाँ` : `${myInboxSummary?.summary?.total || 0}`}
                    </span>
                  </Link>

                  {recentInboxItems.length > 0 ? (
                    <div style={{ marginTop: '0.4rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      {recentInboxItems.map((item: any) => {
                        const isUnread = item?.receipt?.deliveryStatus === 'sent';
                        return (
                          <Link
                            key={item.id}
                            to="/app/circulars?tab=my-inbox"
                            onClick={() => setUserMenuOpen(false)}
                            style={{
                              display: 'block',
                              padding: '0.4rem 0.6rem',
                              borderRadius: '6px',
                              textDecoration: 'none',
                              backgroundColor: isUnread ? '#fffbeb' : '#ffffff',
                              border: `1px solid ${isUnread ? '#fde68a' : '#e2e8f0'}`,
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              {isUnread && (
                                <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#dc2626', flexShrink: 0 }} />
                              )}
                              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {item.subject}
                              </div>
                            </div>
                            <div style={{ fontSize: '0.67rem', color: '#64748b', marginTop: '1px' }}>
                              च.नं. {item.chalaniNo || item.circularNo} • {item.senderBranch}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.71rem', color: '#64748b', padding: '0.35rem 0.6rem 0.15rem' }}>
                      हाल कुनै नयाँ व्यक्तिगत परिपत्र छैन।
                    </div>
                  )}
                </div>

                {/* Menu Items */}
                <div style={{ padding: '0.5rem' }}>
                  <Link
                    to="/app/my-profile"
                    onClick={() => setUserMenuOpen(false)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.625rem',
                      padding: '0.55rem 0.75rem', borderRadius: '8px',
                      textDecoration: 'none', fontSize: '0.825rem', color: N.text,
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#f8fafc'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                  >
                    <User size={15} style={{ color: N.textMuted }} />
                    प्रोफाइल सेटिङ
                  </Link>

                  {user.role === 'super_admin' && (
                    <Link
                      to="/super-admin"
                      onClick={() => setUserMenuOpen(false)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '0.625rem',
                        padding: '0.55rem 0.75rem', borderRadius: '8px',
                        textDecoration: 'none', fontSize: '0.825rem', color: '#2563eb',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#eff6ff'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                    >
                      <Shield size={15} />
                      Super Admin Console
                    </Link>
                  )}

                  <div style={{ borderTop: `1px solid ${N.border}`, marginTop: '4px', paddingTop: '4px' }}>
                    <button
                      onClick={handleLogout}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '0.625rem',
                        padding: '0.55rem 0.75rem', borderRadius: '8px', width: '100%',
                        fontSize: '0.825rem', fontWeight: 500, color: '#ef4444',
                        backgroundColor: 'transparent', border: 'none', cursor: 'pointer',
                        transition: 'background 0.15s', textAlign: 'left',
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#fef2f2'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                    >
                      <LogOut size={15} />
                      लगआउट गर्नुहोस्
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Login Button for Public */}
        {isPublic && !user && (
          <Link
            to="/login"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '6px 14px', borderRadius: '8px',
              background: '#0284c7', color: '#ffffff',
              fontWeight: 600, fontSize: '0.82rem', textDecoration: 'none',
              boxShadow: '0 1px 3px rgba(2,132,199,0.3)', transition: 'all 0.2s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#026ca3'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#0284c7'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
          >
            <User size={14} />
            कर्मचारी लगइन
          </Link>
        )}
      </div>

      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </header>
  );
};

export const AdminBreadcrumb: React.FC = () => {
  const location = useLocation();
  const match = useMemo(() => {
    for (const sec of adminNavSections) {
      for (const item of sec.items) {
        if (item.path === '/app' ? location.pathname === '/app' : location.pathname.startsWith(item.path)) {
          return { section: sec.title, label: item.label, path: item.path };
        }
      }
    }
    return null;
  }, [location.pathname]);

  if (!match || location.pathname === '/app' || location.pathname === '/app/dashboard') {
    return null;
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.45rem',
        fontSize: '0.78rem',
        color: '#475569',
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderLeft: '3.5px solid #003893',
        borderRadius: '8px',
        padding: '0.45rem 0.85rem',
        marginBottom: '1rem',
        flexWrap: 'wrap',
      }}
    >
      <Link to="/app" style={{ color: '#003893', fontWeight: 700, textDecoration: 'none' }}>
        एकीकृत कार्यालय
      </Link>
      <span style={{ color: '#94a3b8' }}>›</span>
      <span style={{ color: '#64748b', fontWeight: 600 }}>{match.section}</span>
      <span style={{ color: '#94a3b8' }}>›</span>
      <span style={{ color: '#0f172a', fontWeight: 800 }}>{match.label}</span>
    </div>
  );
};

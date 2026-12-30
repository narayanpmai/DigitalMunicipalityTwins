import React, { useState, useEffect, useMemo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Settings,
  Menu,
  X,
  ChevronDown,
  Search,
  ChevronsLeft,
  ChevronsRight,
  Star,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { usersApi, type Role as ApiRole } from '../../api/users';
import {
  adminNavSections,
  publicNavSections,
  ROLE_DEFAULT_PINS,
  type NavItem,
  type NavSection,
} from './sidebarNavConfig';
import './shell.css';

export { adminNavSections, publicNavSections, type NavItem, type NavSection };

// ── Official Nepal Government Clean Light Sidebar Tokens (SUTRA / e-Office Style) ──
const S = {
  bg: 'var(--dt-sidebar-bg, #FFFFFF)',
  bgSubtle: '#F8FAFC',
  bgHover: 'var(--dt-sidebar-hover, #F1F5F9)',
  bgActive: 'var(--dt-sidebar-active-bg, #EBF3FE)',
  border: 'var(--dt-border, #E2E8F0)',
  sectionLabel: 'var(--dt-brand-primary-dark, #19478C)',
  sectionMuted: '#334155',
  text: 'var(--dt-sidebar-text, #1E293B)',
  textMuted: 'var(--dt-sidebar-muted, #64748B)',
  textActive: 'var(--dt-brand-primary-dark, #19478C)',
  accent: 'var(--dt-brand-accent, #DC143C)',
};

const MAX_PINNED_ITEMS = 10;
const NEPALI_NUM = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNepaliNum = (n: number): string => String(n).replace(/\d/g, (d) => NEPALI_NUM[Number(d)]);

interface SidebarProps {
  isPublic?: boolean;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isPublic = false,
  mobileOpen,
  onMobileClose,
}) => {
  const location = useLocation();
  const { user } = useAuth();
  const { settings, tenantId, isFeatureAllowed, isPathAllowed } = useTenant();
  const palikaName = settings?.palika_name || 'डिजिटल ट्विन';

  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const isControlledMobile = mobileOpen !== undefined;
  const isMobileOpen = isControlledMobile ? Boolean(mobileOpen) : internalMobileOpen;
  const closeMobile = () => {
    if (onMobileClose) onMobileClose();
    else setInternalMobileOpen(false);
  };
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [pinLimitMsg, setPinLimitMsg] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('p5_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const pinStorageKey = useMemo(() => {
    if (isPublic) return 'p5_sidebar_pinned_v3_public';
    const uid = user?.id || user?.email || 'guest';
    return `p5_sidebar_pinned_v3_${uid}`;
  }, [isPublic, user?.id, user?.email]);

  const getDefaultPinsForUser = (role?: string): string[] => {
    if (isPublic) return [];
    const r = (role || '').toLowerCase();
    return ROLE_DEFAULT_PINS[r] ? [...ROLE_DEFAULT_PINS[r]] : [];
  };

  const [pinnedPaths, setPinnedPaths] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(pinStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(0, MAX_PINNED_ITEMS);
      }
    } catch {}
    return getDefaultPinsForUser(user?.role);
  });

  // Sync per-user pinned menus when switching logged-in account & load from DB User.preferences
  useEffect(() => {
    let active = true;
    try {
      const saved = localStorage.getItem(pinStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setPinnedPaths(parsed.slice(0, MAX_PINNED_ITEMS));
        }
      } else {
        setPinnedPaths(getDefaultPinsForUser(user?.role));
      }
    } catch {
      setPinnedPaths(getDefaultPinsForUser(user?.role));
    }

    if (!isPublic && user?.id) {
      api
        .get('/auth/preferences/pins')
        .then((res: any) => {
          if (!active) return;
          const serverPins = res?.pinnedPaths ?? res?.data?.pinnedPaths;
          if (Array.isArray(serverPins)) {
            const clean = serverPins.slice(0, MAX_PINNED_ITEMS);
            setPinnedPaths(clean);
            try {
              localStorage.setItem(pinStorageKey, JSON.stringify(clean));
            } catch {}
          }
        })
        .catch(() => {
          // Fallback silently to per-user localStorage / branch defaults
        });
    }

    return () => {
      active = false;
    };
  }, [pinStorageKey, isPublic, user?.id, user?.role]);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('p5_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Load dynamic RBAC roles & permissions (from API & synced with localStorage)
  const { data: dbRoles = [] } = useQuery<ApiRole[]>({
    queryKey: ['roles'],
    queryFn: async () => {
      try {
        const roles = await usersApi.getRoles();
        if (Array.isArray(roles) && roles.length > 0) {
          try {
            localStorage.setItem('p5_role_permissions', JSON.stringify(roles));
          } catch {}
          return roles;
        }
      } catch (err) {
        console.warn('Failed to fetch roles from API, reading cache:', err);
      }
      try {
        const cached = localStorage.getItem('p5_role_permissions');
        if (cached) return JSON.parse(cached);
      } catch {}
      return [];
    },
    enabled: !isPublic && !!user,
    staleTime: 30 * 1000,
  });

  const tenantBadge = useMemo(() => {
    const sub = (tenantId || '').toLowerCase();
    const name = (palikaName || '').toLowerCase();
    if (sub.includes('ramechhap') || name.includes('रामेछाप')) return 'RM';
    if (sub.includes('gaushala') || name.includes('गौशाला')) return 'GM';
    if (sub.includes('khada') || sub.includes('khanda') || name.includes('खाँडादेवी')) return 'KD';
    if (sub.includes('benighat') || name.includes('बेनिघाट')) return 'BR';
    if (sub.includes('helambu') || name.includes('हेलम्बु')) return 'HM';
    if (sub.includes('melamchi') || name.includes('मेलम्ची')) return 'MM';
    if (sub.includes('indrawati') || name.includes('इन्द्रावती')) return 'IW';
    if (sub.includes('galchhi') || name.includes('गल्छी')) return 'GL';
    if (!sub || sub.includes('panchpokhari')) return 'P5';
    return sub.replace(/[^a-z0-9]/g, '').slice(0, 2).toUpperCase() || 'LG';
  }, [tenantId, palikaName]);

  const currentSections = useMemo(() => {
    if (isPublic) {
      return publicNavSections
        .map((section) => ({
          ...section,
          items: section.items.filter((item) => isPathAllowed(item.path)),
        }))
        .filter((section) => section.items.length > 0);
    }
    const userRole = user?.role || 'admin';
    const isSuper = userRole === 'super_admin' || userRole === 'it_admin' || userRole === 'admin';

    // Find permissions for current role from dbRoles or cached matrix
    let rolePermissions: string[] | null = null;
    if (!isSuper) {
      const activeRoleObj = dbRoles.find((r) => r.name === userRole);
      if (activeRoleObj && Array.isArray(activeRoleObj.permissions)) {
        rolePermissions = activeRoleObj.permissions;
      } else {
        try {
          const cached = localStorage.getItem('p5_role_permissions');
          if (cached) {
            const list = JSON.parse(cached);
            const found = list.find((r: any) => r.name === userRole);
            if (found && Array.isArray(found.permissions)) {
              rolePermissions = found.permissions;
            }
          }
        } catch {}
      }
    }

    return adminNavSections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          // Enforce tenant-licensed module package (e.g. Gaushala 6-module suite)
          if (userRole !== 'super_admin' && (!isFeatureAllowed(item.featureId) || !isPathAllowed(item.path))) {
            return false;
          }
          // Super admin and Palika Admin can see all licensed modules
          if (isSuper) {
            if (item.roles && !item.roles.includes(userRole)) {
              if (item.roles.includes('super_admin') && !item.roles.includes('admin') && userRole !== 'super_admin') {
                return false;
              }
            }
            return true;
          }

          // If linked to an RBAC Matrix feature: the Matrix IS the single source of truth!
          // Branch roles see only their assigned branch features + any specific feature ticked in Admin Console.
          if (item.featureId) {
            return Boolean(rolePermissions && rolePermissions.includes(item.featureId));
          }

          // System-only items without featureId (Admin Console, IT Branch, Audit Logs, Super Admin)
          if (item.roles && item.roles.length > 0) {
            if (!item.roles.includes(userRole)) return false;
          }

          return true;
        }),
      }))
      .filter((section) => section.items.length > 0);
  }, [isPublic, user?.role, dbRoles, isFeatureAllowed, isPathAllowed]);

  // Track expanded state for sections (first priority section + active route open by default)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    currentSections.forEach((sec, idx) => {
      const hasActive = sec.items.some((item) =>
        item.path === '/' || item.path === '/app'
          ? location.pathname === item.path
          : location.pathname.startsWith(item.path)
      );
      initial[sec.title] = idx === 0 || hasActive;
    });
    return initial;
  });

  const allPinnedItems = useMemo(() => {
    const allItems = currentSections.flatMap((s) => s.items);
    const seen = new Set<string>();
    return pinnedPaths
      .map((p) => allItems.find((i) => i.path === p))
      .filter((x): x is NavItem => {
        if (!x || seen.has(x.path)) return false;
        seen.add(x.path);
        return true;
      })
      .slice(0, MAX_PINNED_ITEMS);
  }, [currentSections, pinnedPaths]);

  const togglePin = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    e.stopPropagation();
    const availablePaths = new Set(currentSections.flatMap((s) => s.items.map((i) => i.path)));
    setPinnedPaths((prev) => {
      const validPrev = prev.filter((p) => availablePaths.has(p));
      let next: string[];
      if (validPrev.includes(path)) {
        next = validPrev.filter((p) => p !== path);
        setPinLimitMsg(null);
      } else {
        if (validPrev.length >= MAX_PINNED_ITEMS) {
          setPinLimitMsg(`अधिकतम ${toNepaliNum(MAX_PINNED_ITEMS)} वटा मेनु मात्र पिन गर्न मिल्छ — नयाँ थप्न पहिले कुनै एक हटाउनुहोस्।`);
          setTimeout(() => setPinLimitMsg(null), 3500);
          return validPrev;
        }
        next = [...validPrev, path];
        setPinLimitMsg(null);
      }
      try {
        localStorage.setItem(pinStorageKey, JSON.stringify(next));
      } catch {}
      if (!isPublic && user?.id) {
        api.put('/auth/preferences/pins', { pinnedPaths: next }).catch(() => {});
      }
      return next;
    });
  };

  const visibleSections = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    const pinnedSet = new Set(allPinnedItems.map((i) => i.path));
    const seenPaths = new Set<string>();

    return currentSections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter((it) => {
          // Avoid rendering duplicates across sections or between Pinned and lower sections
          if (!q && pinnedSet.has(it.path)) return false;
          if (seenPaths.has(it.path)) return false;
          seenPaths.add(it.path);
          if (!q) return true;
          return (
            it.label.toLowerCase().includes(q) ||
            (it.badge || '').toLowerCase().includes(q) ||
            it.path.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [currentSections, allPinnedItems, sidebarQuery]);

  useEffect(() => {
    if (onMobileClose) onMobileClose();
    else setInternalMobileOpen(false);
    // Ensure section with active route stays open
    currentSections.forEach((sec) => {
      const isCurrentActive = sec.items.some((item) =>
        item.path === '/' || item.path === '/app'
          ? location.pathname === item.path
          : location.pathname.startsWith(item.path)
      );
      if (isCurrentActive) {
        setOpenSections((prev) => ({ ...prev, [sec.title]: true }));
      }
    });
  }, [location.pathname, isPublic]);

  useEffect(() => {
    if (!isMobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (onMobileClose) onMobileClose();
        else setInternalMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isMobileOpen, onMobileClose]);

  const toggleSection = (title: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [title]: prev[title] === undefined ? false : !prev[title],
    }));
  };

  const navContent = (
    <>
      {/* Compact Workspace Navigation Header (avoids duplicating top Navbar branding) */}
      <div
        style={{
          padding: isCollapsed ? '0.68rem 0.5rem' : '0.68rem 0.85rem',
          borderBottom: `1px solid ${S.border}`,
          borderTop: '3px solid var(--dt-brand-primary, #2460B9)',
          backgroundColor: S.bgSubtle,
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          gap: '0.5rem',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', minWidth: 0 }}>
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              flexShrink: 0,
              background: 'linear-gradient(135deg, #2460B9, #19478C)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.75rem',
              fontWeight: 800,
              borderBottom: '2px solid #DC143C',
              boxShadow: '0 1px 4px rgba(25, 71, 140, 0.22)',
            }}
            title={palikaName}
          >
            {tenantBadge}
          </div>
          {!isCollapsed && (
            <div style={{ minWidth: 0 }}>
              <div style={{ color: '#0F172A', fontWeight: 800, fontSize: '0.77rem', lineHeight: 1.25 }}>
                {isPublic ? 'नागरिक सेवा मेनु' : 'स्थानीय सरकार एकीकृत प्रणाली'}
              </div>
              <div style={{ color: S.textMuted, fontSize: '0.75rem', fontWeight: 700, marginTop: '2px', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span>{isPublic ? 'स्थानीय सरकार एकीकृत प्रणाली' : 'कार्यालय कार्यकक्ष'}</span>
                <span style={{ background: '#EBF3FE', color: '#19478C', border: '1px solid #BFDBFE', borderRadius: '999px', padding: '0 6px', fontSize: '0.72rem', fontWeight: 800 }}>
                  v3.0
                </span>
              </div>
            </div>
          )}
        </div>
        {!isCollapsed && (
          <button
            type="button"
            onClick={toggleCollapse}
            title="साइडबार खुम्च्याउनुहोस्"
            aria-label="साइडबार खुम्च्याउनुहोस्"
            style={{
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: '#475569',
              borderRadius: '6px',
              width: '26px',
              height: '26px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <ChevronsLeft size={14} />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {isCollapsed && (
        <div style={{ padding: '0.45rem 0', display: 'flex', justifyContent: 'center', borderBottom: `1px solid ${S.border}`, backgroundColor: S.bgSubtle }}>
          <button
            type="button"
            onClick={toggleCollapse}
            title="साइडबार खोल्नुहोस्"
            aria-label="साइडबार खोल्नुहोस्"
            style={{
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: '#19478C',
              borderRadius: '6px',
              width: '32px',
              height: '28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronsRight size={15} />
          </button>
        </div>
      )}

      {/* Quick Module Filter Search */}
      {!isCollapsed && (
        <div style={{ padding: '0.6rem 0.68rem 0.42rem', flexShrink: 0, borderBottom: `1px solid ${S.border}` }}>
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', color: S.textMuted }} />
            <input
              type="text"
              className="sidebar-search"
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              placeholder="मोड्युल खोज्नुहोस् (जस्तै: चलानी, योजना)..."
              aria-label="साइडबार मोड्युल खोज्नुहोस्"
              style={{
                width: '100%',
                padding: '0.4rem 1.65rem 0.4rem 1.8rem',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: S.bgSubtle,
                color: '#0F172A',
                fontSize: '0.76rem',
                fontWeight: 500,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            {sidebarQuery && (
              <button
                type="button"
                onClick={() => setSidebarQuery('')}
                style={{ position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', padding: 0 }}
                title="खाली गर्नुहोस्"
                aria-label="खोज खाली गर्नुहोस्"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Nav Sections with Collapsible Accordion */}
      <div className="dt-sidebar-scroll" style={{ padding: isCollapsed ? '0.5rem 0.35rem' : '0.5rem 0.625rem' }}>
        {/* Pin Limit Warning */}
        {!isCollapsed && pinLimitMsg && (
          <div
            style={{
              marginBottom: '0.55rem',
              padding: '0.45rem 0.6rem',
              borderRadius: '7px',
              backgroundColor: '#FEF3C7',
              border: '1px solid #FDE68A',
              color: '#92400E',
              fontSize: '0.72rem',
              lineHeight: 1.4,
              fontWeight: 600,
            }}
          >
            {pinLimitMsg}
          </div>
        )}

        {/* Pinned Quick Favorites (Up to 10 per user) */}
        {!isCollapsed && !sidebarQuery.trim() && allPinnedItems.length > 0 && (
          <div style={{ marginBottom: '0.7rem', paddingBottom: '0.6rem', borderBottom: `1px solid ${S.border}` }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#92400E', padding: '0.2rem 0.45rem', marginBottom: '0.28rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Star size={11} fill="#F59E0B" color="#D97706" /> प्रमुख छिटो मेनु (Pinned)
              </span>
              <span
                style={{
                  backgroundColor: '#FEF3C7',
                  color: '#92400E',
                  border: '1px solid #FDE68A',
                  borderRadius: '999px',
                  padding: '0 6px',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                }}
                title={`अधिकतम ${toNepaliNum(MAX_PINNED_ITEMS)} वटा मेनु पिन गर्न सकिन्छ`}
              >
                {toNepaliNum(allPinnedItems.length)}/{toNepaliNum(MAX_PINNED_ITEMS)}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {allPinnedItems.map((item) => {
                const isItemActive =
                  item.path === '/' || item.path === '/app'
                    ? location.pathname === item.path
                    : location.pathname.startsWith(item.path);
                return (
                  <div
                    key={`pin-${item.path}`}
                    className={`dt-sidebar-item-row ${isItemActive ? 'is-active' : ''}`}
                    style={{ backgroundColor: isItemActive ? S.bgActive : '#F8FAFC' }}
                  >
                    <NavLink
                      to={item.path}
                      end={item.path === '/' || item.path === '/app'}
                      onClick={closeMobile}
                      className="dt-sidebar-item-link"
                      style={{
                        fontWeight: isItemActive ? 700 : 600,
                        color: isItemActive ? S.textActive : S.text,
                      }}
                    >
                      <span style={{ flexShrink: 0 }}>{item.icon}</span>
                      <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.label}
                      </span>
                    </NavLink>
                    <button
                      type="button"
                      onClick={(e) => togglePin(e, item.path)}
                      className="dt-sidebar-pin-btn"
                      title="पिन हटाउनुहोस्"
                      aria-label={`${item.label} पिन हटाउनुहोस्`}
                    >
                      <Star size={11} fill="#F59E0B" color="#D97706" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {visibleSections.map((section) => {
          const isOpen = sidebarQuery.trim() ? true : (openSections[section.title] ?? false);
          const hasActiveItem = section.items.some((item) =>
            item.path === '/' || item.path === '/app'
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path)
          );

          return (
            <div key={section.title} style={{ marginBottom: isCollapsed ? '0.45rem' : '0.55rem' }}>
              {/* Section Accordion Header */}
              {!isCollapsed && (
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleSection(section.title)}
                className={`dt-sidebar-section-btn ${hasActiveItem ? 'has-active' : ''}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
                  <span
                    style={{
                      fontSize: '0.73rem',
                      fontWeight: 800,
                      letterSpacing: '0.01em',
                      color: hasActiveItem ? S.sectionLabel : S.sectionMuted,
                      lineHeight: 1.3,
                    }}
                  >
                    {section.title}
                  </span>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      padding: '1px 6px',
                      borderRadius: '10px',
                      backgroundColor: hasActiveItem ? '#DBEAFE' : '#F1F5F9',
                      color: hasActiveItem ? '#19478C' : '#475569',
                      border: `1px solid ${hasActiveItem ? '#BFDBFE' : '#E2E8F0'}`,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {section.items.length}
                  </span>
                </div>
                <ChevronDown
                  size={14}
                  style={{
                    color: hasActiveItem ? S.sectionLabel : S.textMuted,
                    transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)',
                    transition: 'transform 0.2s ease',
                    flexShrink: 0,
                  }}
                />
              </button>
              )}

              {/* Nav Items */}
              {(isOpen || isCollapsed) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', paddingBottom: '0.2rem' }}>
                  {section.items.map((item) => {
                    if (item.comingSoon) {
                      if (isCollapsed) return null;
                      return (
                        <div
                          key={item.path}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.625rem',
                            padding: '0.48rem 0.625rem',
                            borderRadius: '8px',
                            fontSize: '0.82rem',
                            fontWeight: 500,
                            color: '#94A3B8',
                            backgroundColor: 'transparent',
                            cursor: 'not-allowed',
                          }}
                          title="यो सुविधा निर्माण हुँदैछ"
                        >
                          <span style={{ opacity: 0.65, flexShrink: 0 }}>{item.icon}</span>
                          <span style={{ flex: 1, lineHeight: 1.3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            {item.label}
                            <span style={{ fontSize: '0.72rem', background: '#F1F5F9', color: '#64748B', border: '1px solid #E2E8F0', padding: '1px 5px', borderRadius: '4px', letterSpacing: '0.03em' }}>
                              Coming Soon
                            </span>
                          </span>
                        </div>
                      );
                    }

                    const isPinned = pinnedPaths.includes(item.path);
                    const isItemActive =
                      item.path === '/' || item.path === '/app'
                        ? location.pathname === item.path
                        : location.pathname.startsWith(item.path);
                    return (
                      <div
                        key={item.path}
                        className={`dt-sidebar-item-row ${isItemActive ? 'is-active' : ''}`}
                      >
                        <NavLink
                          to={item.path}
                          end={item.path === '/' || item.path === '/app'}
                          onClick={closeMobile}
                          title={item.label}
                          className="dt-sidebar-item-link"
                          style={{
                            justifyContent: isCollapsed ? 'center' : 'flex-start',
                            padding: isCollapsed ? '0.52rem 0.35rem' : '0.46rem 0.55rem',
                            fontWeight: isItemActive ? 700 : 500,
                            color: isItemActive ? S.textActive : S.text,
                          }}
                        >
                          <span style={{ opacity: isItemActive ? 1 : 0.88, flexShrink: 0 }}>{item.icon}</span>
                          {!isCollapsed && (
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                              {item.label}
                            </span>
                          )}
                        </NavLink>
                        {!isCollapsed && (
                          <button
                            type="button"
                            onClick={(e) => togglePin(e, item.path)}
                            className="dt-sidebar-pin-btn"
                            title={isPinned ? 'पिन हटाउनुहोस्' : 'शीर्षमा पिन गर्नुहोस्'}
                            aria-label={`${item.label} ${isPinned ? 'पिन हटाउनुहोस्' : 'शीर्षमा पिन गर्नुहोस्'}`}
                            style={{ opacity: isPinned ? 1 : 0.55 }}
                          >
                            <Star size={11} fill={isPinned ? '#F59E0B' : 'none'} color={isPinned ? '#D97706' : '#94A3B8'} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div
        style={{
          padding: isCollapsed ? '0.68rem 0.5rem' : '0.7rem 0.9rem',
          borderTop: `1px solid ${S.border}`,
          backgroundColor: S.bgSubtle,
          fontSize: '0.72rem',
          color: S.textMuted,
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          gap: '0.5rem',
        }}
        title={palikaName}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
          <Settings size={13} color="#19478C" style={{ flexShrink: 0 }} />
          {!isCollapsed && (
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: '#334155' }}>
              {palikaName}
            </span>
          )}
        </span>
        {!isCollapsed && (
          <span style={{ fontSize: '0.75rem', padding: '1px 6px', borderRadius: '999px', backgroundColor: '#EBF3FE', color: '#19478C', border: '1px solid #BFDBFE', fontWeight: 700, flexShrink: 0 }}>
            Gov UI
          </span>
        )}
      </div>
    </>
  );

  return (
    <>
      {/* Fallback Mobile Toggle only when Sidebar is mounted standalone without StaffWorkspaceShell */}
      {!isControlledMobile && (
        <button
          type="button"
          onClick={() => setInternalMobileOpen(!internalMobileOpen)}
          style={{
            position: 'fixed',
            bottom: '1.5rem',
            right: '1.5rem',
            zIndex: 1000,
            width: '52px',
            height: '52px',
            borderRadius: '50%',
            backgroundColor: '#19478C',
            color: '#ffffff',
            border: '2px solid #DC143C',
            cursor: 'pointer',
            boxShadow: '0 4px 16px rgba(25, 71, 140, 0.35)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          className="sidebar-mobile-toggle"
          aria-label="Toggle navigation menu"
        >
          {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      )}

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          onClick={closeMobile}
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(2px)',
            zIndex: 'var(--dt-z-drawer-backdrop, 900)',
          }}
          className="sidebar-overlay"
        />
      )}

      {/* Desktop Sidebar */}
      <aside
        aria-label="प्रशासन साइडबार नेभिगेसन"
        style={{
          width: isCollapsed ? 'var(--dt-sidebar-collapsed-width, 68px)' : 'var(--dt-sidebar-width, 268px)',
        }}
        className="sidebar-desktop dt-sidebar-desktop"
      >
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      <aside
        id="staff-sidebar-drawer"
        role="dialog"
        aria-modal={isMobileOpen}
        aria-label="प्रशासन नेभिगेसन मेनु"
        style={{
          transform: isMobileOpen ? 'translateX(0)' : 'translateX(-100%)',
        }}
        className="sidebar-mobile dt-sidebar-mobile-drawer"
      >
        <div
          style={{
            padding: '0.9rem 1rem',
            backgroundColor: '#19478C',
            borderBottom: '2.5px solid #DC143C',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#FFFFFF' }}>
            🏛️ {palikaName}
          </span>
          <button
            type="button"
            onClick={closeMobile}
            aria-label="मेनु बन्द गर्नुहोस्"
            style={{ background: 'rgba(255,255,255,0.14)', border: 'none', borderRadius: '6px', cursor: 'pointer', color: '#FFFFFF', padding: '4px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={18} />
          </button>
        </div>
        {navContent}
      </aside>
    </>
  );
};

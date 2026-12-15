import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  MapPin,
  Megaphone,
  Monitor,
  Newspaper,
  Pin,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Share2,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import {
  publicNoticesApi,
  type PublicNoticeCategory,
  type PublicNoticeNewsItem,
} from '../../api/publicNotices';
import { useTenant } from '../../context/TenantContext';
import { getNepalTodayBs } from '../../utils/nepaliCalendar';
import { useOfficialBranches } from '../../hooks/useOfficialBranches';
import './PublicNoticesNewsPage.css';

type AdminTab = 'all_notices' | 'sync_ticker';

const CATEGORY_LABELS: Record<PublicNoticeCategory, string> = {
  service_delivery: 'सेवा प्रवाह सूचना',
  notice: 'आधिकारिक सूचना',
  recruitment: 'कर्मचारी पदपूर्ति (e-Recruit)',
  procurement: 'खरिद / बोलपत्र सूचना',
  training: 'खुला नागरिक तालिम',
  news: 'समाचार / अपडेट',
  press_release: 'प्रेस विज्ञप्ति',
  activity: 'पालिका गतिविधि',
  event: 'कार्यक्रम / समारोह',
  emergency: 'आपत्कालीन सूचना',
};

const CATEGORY_BADGE_STYLES: Record<PublicNoticeCategory, { bg: string; color: string; accent: string }> = {
  service_delivery: { bg: '#E0F2FE', color: '#0369A1', accent: '#0284C7' },
  notice: { bg: '#DBEAFE', color: '#1E40AF', accent: '#19478C' },
  recruitment: { bg: '#FEF3C7', color: '#92400E', accent: '#D97706' },
  procurement: { bg: '#E0E7FF', color: '#3730A3', accent: '#4F46E5' },
  training: { bg: '#CCFBF1', color: '#115E59', accent: '#0D9488' },
  news: { bg: '#F3E8FF', color: '#6B21A8', accent: '#7C3AED' },
  press_release: { bg: '#FCE7F3', color: '#9D174D', accent: '#DB2777' },
  activity: { bg: '#DCFCE7', color: '#166534', accent: '#16A34A' },
  event: { bg: '#ECFCCB', color: '#3F6212', accent: '#65A30D' },
  emergency: { bg: '#FEE2E2', color: '#B91C1C', accent: '#DC143C' },
};

const toNepaliNum = (val: number | string): string =>
  String(val).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)]);

const getCategoryIcon = (cat: PublicNoticeCategory, size = 22) => {
  switch (cat) {
    case 'recruitment':
      return <Briefcase size={size} />;
    case 'procurement':
      return <ShoppingCart size={size} />;
    case 'training':
      return <GraduationCap size={size} />;
    case 'news':
    case 'press_release':
      return <Newspaper size={size} />;
    case 'activity':
    case 'event':
      return <Camera size={size} />;
    case 'emergency':
      return <AlertTriangle size={size} />;
    default:
      return <FileText size={size} />;
  }
};

const cardStyle: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  borderRadius: '14px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.5rem 0.65rem',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  fontSize: '0.84rem',
  color: '#0F172A',
  backgroundColor: '#FFFFFF',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  fontSize: '0.76rem',
  fontWeight: 700,
  color: '#1E293B',
  display: 'block',
  marginBottom: '0.25rem',
};

export const PublicNoticesNewsPage: React.FC<{ isPublic?: boolean }> = ({ isPublic = false }) => {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const { settings, tenantId } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  const catParam = searchParams.get('category') || 'all';
  const noticeIdParam = searchParams.get('noticeId') || '';
  const [categoryFilter, setCategoryFilter] = useState<string>(catParam);
  const [adminTab, setAdminTab] = useState<AdminTab>('all_notices');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [detailItem, setDetailItem] = useState<PublicNoticeNewsItem | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const PAGE_SIZE = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [categoryFilter, branchFilter, searchTerm, adminTab]);

  const {
    branches: officialBranches,
    palikaBranches,
    wardBranches,
    branchNames: officialBranchNames,
    defaultBranchName,
  } = useOfficialBranches({ enabled: !isPublic });

  const [form, setForm] = useState({
    category: 'service_delivery' as PublicNoticeCategory,
    referenceNo: '',
    title: '',
    summary: '',
    bodyContent: '',
    wardNo: 0,
    branchName: '',
    publishedDateBs: getNepalTodayBs(),
    expiryDateAd: '',
    attachmentUrl: '',
    coverImageUrl: '',
    galleryImages: [] as string[],
    isBreakingTicker: true,
    isPinned: false,
    publishStatus: 'published' as 'draft' | 'published' | 'archived',
    eventDateBs: getNepalTodayBs(),
    startTime: '',
    endTime: '',
    venue: '',
    organizer: '',
    showOnTv: true,
  });

  useEffect(() => {
    if (!defaultBranchName) return;
    setForm((prev) => (prev.branchName ? prev : { ...prev, branchName: defaultBranchName }));
  }, [defaultBranchName]);

  const { data: pubAllData } = useQuery({
    queryKey: ['public-notices-public-all', tenantId],
    queryFn: () =>
      publicNoticesApi.listPublic({
        includeLinkedFeeds: true,
      }),
    enabled: isPublic,
    staleTime: 60_000,
  });

  const { data: pubData, isLoading: isPubLoading } = useQuery({
    queryKey: ['public-notices-public', tenantId, categoryFilter, branchFilter, searchTerm],
    queryFn: () =>
      publicNoticesApi.listPublic({
        category: categoryFilter !== 'all' ? categoryFilter : undefined,
        branchName: branchFilter !== 'all' ? branchFilter : undefined,
        includeLinkedFeeds: true,
        search: searchTerm || undefined,
      }),
    enabled: isPublic,
  });

  // Auto-open specific notice when arriving from Homepage Scrolling Ticker (?noticeId=...)
  useEffect(() => {
    if (!isPublic || !noticeIdParam || detailItem) return;
    const found = (pubData?.items || []).find((x) => x.id === noticeIdParam);
    if (found) {
      setDetailItem(found);
    } else {
      publicNoticesApi
        .getPublicDetail(noticeIdParam)
        .then((res) => {
          if (res?.item) setDetailItem(res.item);
        })
        .catch(() => {});
    }
  }, [isPublic, noticeIdParam, pubData?.items, detailItem]);

  const { data: adminData, isLoading: isAdminLoading } = useQuery({
    queryKey: ['public-notices-admin', tenantId, searchTerm],
    queryFn: () => publicNoticesApi.listAdmin({ search: searchTerm || undefined }),
    enabled: !isPublic,
  });

  const { data: candidatesData, refetch: refetchCandidates } = useQuery({
    queryKey: ['public-notices-candidates', tenantId],
    queryFn: () => publicNoticesApi.listSourceCandidates(),
    enabled: !isPublic && adminTab === 'sync_ticker',
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['public-notices-public'] });
    queryClient.invalidateQueries({ queryKey: ['public-notices-admin'] });
    queryClient.invalidateQueries({ queryKey: ['public-notices-candidates'] });
    queryClient.invalidateQueries({ queryKey: ['home-public-notices'] });
    queryClient.invalidateQueries({ queryKey: ['home-public-ticker'] });
  };

  const createMutation = useMutation({
    mutationFn: () =>
      publicNoticesApi.createAdmin({
        ...form,
        expiryDateAd: form.expiryDateAd ? new Date(form.expiryDateAd).toISOString() : null,
      }),
    onSuccess: () => {
      invalidateAll();
      setShowCreateModal(false);
      setForm({
        ...form,
        referenceNo: '',
        title: '',
        summary: '',
        bodyContent: '',
        attachmentUrl: '',
        coverImageUrl: '',
        galleryImages: [],
        startTime: '',
        endTime: '',
        venue: '',
        organizer: '',
        showOnTv: true,
      });
      setNotice({ type: 'success', text: 'नयाँ सूचना/समाचार सफलतापूर्वक प्रकाशित र संचित गरियो।' });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const syncSourcesMutation = useMutation({
    mutationFn: (payload: { syncAll?: boolean; sourceKeys?: string[] }) => publicNoticesApi.syncSources(payload),
    onSuccess: (res) => {
      invalidateAll();
      refetchCandidates();
      setNotice({
        type: 'success',
        text: `${res.archivedCount} वटा नयाँ सूचना एकीकृत केन्द्रमा संचित गरियो (${res.skippedDuplicates} पहिले नै संचित)।`,
      });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const patchMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, any> }) =>
      publicNoticesApi.updateAdmin(id, payload),
    onSuccess: () => invalidateAll(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => publicNoticesApi.deleteAdmin(id),
    onSuccess: () => {
      invalidateAll();
      setNotice({ type: 'success', text: 'अभिलेख हटाइयो।' });
    },
  });

  const handleUpload = async (file: File, target: 'pdf' | 'cover' | 'gallery') => {
    try {
      const res = await publicNoticesApi.uploadMedia(file);
      if (target === 'pdf') setForm((f) => ({ ...f, attachmentUrl: res.url }));
      else if (target === 'cover') setForm((f) => ({ ...f, coverImageUrl: res.url }));
      else setForm((f) => ({ ...f, galleryImages: [...f.galleryImages, res.url] }));
      setNotice({ type: 'success', text: `फाइल अपलोड सफल (${res.filename})।` });
    } catch (e: any) {
      setNotice({ type: 'error', text: e?.response?.data?.detail || e.message });
    }
  };

  const openDetailModal = async (it: PublicNoticeNewsItem) => {
    setDetailItem(it);
    if (isPublic && !it.isExternalFeed) {
      try {
        const fresh = await publicNoticesApi.getPublicDetail(it.id);
        setDetailItem(fresh.item);
      } catch {
        // Keep snapshot
      }
    }
  };

  const allAdminItems = adminData?.items || [];
  const tickerPinnedCount = allAdminItems.filter((it) => it.isBreakingTicker || it.isPinned).length;
  const filteredAdminItems = allAdminItems.filter((it) => {
    if (branchFilter !== 'all' && (it.branchName || '') !== branchFilter) return false;
    if (categoryFilter !== 'all' && it.category !== categoryFilter) return false;
    if (adminTab === 'sync_ticker') return it.isBreakingTicker || it.isPinned;
    return true;
  });

  const filterBranchOptions = isPublic
    ? pubAllData?.branches || pubData?.branches || []
    : officialBranchNames;

  const items = isPublic ? pubData?.items || [] : filteredAdminItems;
  const allPublicPool = pubAllData?.items || pubData?.items || [];
  const sourceCandidates = candidatesData?.items || [];
  const unarchivedCount = sourceCandidates.filter((c) => !c.alreadyArchived).length;
  const headerPalika = isPublic ? pubData?.municipalityName || pubAllData?.municipalityName || palikaName : palikaName;

  // Editorial News Portal Computed Collections (Public View)
  const isFiltered = categoryFilter !== 'all' || branchFilter !== 'all' || searchTerm.trim() !== '';
  const scheduledEvents = useMemo(
    () =>
      allPublicPool
        .filter((it) => it.category === 'event' || Boolean(it.startTime) || Boolean(it.venue))
        .slice(0, 4),
    [allPublicPool]
  );

  const breakingItems = useMemo(() => {
    const pinned = allPublicPool.filter((it) => it.isBreakingTicker || it.isPinned);
    return (pinned.length > 0 ? pinned : allPublicPool).slice(0, 6);
  }, [allPublicPool]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const it of allPublicPool) {
      map[it.category] = (map[it.category] || 0) + 1;
    }
    return map;
  }, [allPublicPool]);

  const featuredLeadItem = !isFiltered && currentPage === 1 && items.length > 0 ? items[0] : null;
  const latestSidebarItems = useMemo(
    () => (allPublicPool.length > 1 ? allPublicPool.slice(1, 6) : allPublicPool.slice(0, 5)),
    [allPublicPool]
  );

  const feedItems = featuredLeadItem ? items.slice(1) : items;
  const totalPages = Math.max(1, Math.ceil(feedItems.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedFeedItems = feedItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleCopyShareLink = (it: PublicNoticeNewsItem) => {
    const url = `${window.location.origin}/notices?noticeId=${encodeURIComponent(it.id)}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedId(it.id);
    setTimeout(() => setCopiedId((prev) => (prev === it.id ? null : prev)), 2200);
  };

  if (isPublic) {
    return (
      <div className="np-news-shell">
        {/* ── 1. OFFICIAL NEWSPAPER MASTHEAD ─────────────────────────────── */}
        <header className="np-masthead">
          <div className="np-masthead-top">
            <span className="np-masthead-kicker">
              <Newspaper size={14} />
              आधिकारिक सूचना तथा समाचार पोर्टल (Official News Desk)
            </span>
            <div className="np-masthead-meta">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Calendar size={14} color="#19478C" /> आजको मिति: वि.सं. {toNepaliNum(getNepalTodayBs())}
              </span>
              <span>•</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Bell size={14} color="#DC143C" /> कुल प्रकाशित: {toNepaliNum(allPublicPool.length)} सूचना / समाचार
              </span>
            </div>
          </div>

          <div className="np-masthead-body">
            <div>
              <h1 className="np-masthead-title">
                <span>{headerPalika}</span> — दैनिक गतिविधि, सूचना, समाचार र कार्यक्रम तालिका
              </h1>
              <p className="np-masthead-sub">
                पालिका तथा सम्पूर्ण वडा कार्यालयहरूका दैनिक गतिविधि, आजका कार्यक्रम समय तालिका, सेवा प्रवाह सूचना, कर्मचारी पदपूर्ति नतिजा र ताजा समाचार केन्द्र।
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <Link
                to="/tv-board"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.55rem 0.95rem',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #0F2942 0%, #1E3A8A 100%)',
                  color: '#FDE047',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  textDecoration: 'none',
                  boxShadow: '0 4px 12px rgba(15, 41, 66, 0.22)',
                }}
              >
                <Monitor size={15} />
                <span>कार्यालय TV बोर्ड (Presentation)</span>
              </Link>
              <Link
                to="/badapatra-tv"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.55rem 0.95rem',
                  borderRadius: '10px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  color: '#0F4C81',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  textDecoration: 'none',
                }}
              >
                <FileText size={15} />
                <span>वडापत्र TV</span>
              </Link>
            </div>
          </div>
        </header>

        {/* ── 2b. TODAY'S PROGRAM SCHEDULE & DAILY ACTIVITY STRIP ─────────── */}
        {!isFiltered && scheduledEvents.length > 0 && (
          <section
            style={{
              background: 'linear-gradient(135deg, #FFFBEB 0%, #FFFFFF 60%, #EFF6FF 100%)',
              border: '1px solid #FDE68A',
              borderLeft: '5px solid #D97706',
              borderRadius: '14px',
              padding: '0.95rem 1.15rem',
              marginBottom: '1rem',
              boxShadow: '0 4px 14px rgba(217, 119, 6, 0.08)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 900, fontSize: '0.95rem', color: '#92400E' }}>
                <Calendar size={17} color="#D97706" />
                <span>कार्यक्रम समय तालिका (Program Schedule)</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setCategoryFilter('event')}
                  style={{ background: '#FEF3C7', border: '1px solid #FDE68A', color: '#92400E', borderRadius: '999px', padding: '0.2rem 0.7rem', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer' }}
                >
                  सबै कार्यक्रम ({toNepaliNum(categoryCounts['event'] || scheduledEvents.length)})
                </button>
                <button
                  type="button"
                  onClick={() => setCategoryFilter('activity')}
                  style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46', borderRadius: '999px', padding: '0.2rem 0.7rem', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer' }}
                >
                  दैनिक गतिविधि ({toNepaliNum(categoryCounts['activity'] || 0)})
                </button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.7rem' }}>
              {scheduledEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => openDetailModal(ev)}
                  style={{
                    textAlign: 'left',
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    padding: '0.7rem 0.85rem',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: '0.84rem', color: '#0F172A', lineHeight: 1.35 }}>
                    {ev.title}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', fontSize: '0.74rem', color: '#475569', fontWeight: 600 }}>
                    {(ev.eventDateBs || ev.publishedDateBs) && (
                      <span style={{ color: '#1E40AF', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <Calendar size={12} /> {ev.eventDateBs || ev.publishedDateBs}
                      </span>
                    )}
                    {ev.startTime && (
                      <span style={{ color: '#B45309', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <Clock size={12} /> {ev.startTime}{ev.endTime ? ` - ${ev.endTime}` : ''}
                      </span>
                    )}
                    {ev.venue && (
                      <span style={{ color: '#047857', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <MapPin size={12} /> {ev.venue}
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ── 2. BREAKING FLASH STRIP ────────────────────────────────────── */}
        {breakingItems.length > 0 && (
          <div className="np-flash-bar" aria-label="ताजा तथा प्रमुख सूचना">
            <span className="np-flash-badge">
              <span className="np-flash-dot" />
              ताजा सूचना
            </span>
            <div className="np-flash-items">
              {breakingItems.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => openDetailModal(b)}
                  className="np-flash-link"
                >
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      backgroundColor: CATEGORY_BADGE_STYLES[b.category]?.accent || '#19478C',
                      flexShrink: 0,
                    }}
                  />
                  <span>{b.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── 3. EDITORIAL SEARCH, DROPDOWNS & SECTION CHIPS ─────────────── */}
        <section className="np-filter-bar" aria-label="सूचना तथा समाचार खोज र वर्गीकरण">
          <div className="np-filter-controls">
            <div style={{ position: 'relative', flex: '1 1 250px' }}>
              <Search size={15} style={{ position: 'absolute', left: '11px', top: '11px', color: '#64748B' }} />
              <input
                type="text"
                placeholder="शीर्षक, चलानी/विज्ञापन नं., शाखा वा समाचार विषय खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ ...inputStyle, paddingLeft: '2.1rem' }}
              />
            </div>

            <select
              aria-label="सूचनाको प्रकार छान्नुहोस्"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{ ...inputStyle, width: 'auto', minWidth: '215px', maxWidth: '260px', fontWeight: 700 }}
            >
              <option value="all">सबै सूचनाका प्रकार ({toNepaliNum(allPublicPool.length)})</option>
              {(Object.entries(CATEGORY_LABELS) as [PublicNoticeCategory, string][]).map(([key, label]) => (
                <option key={key} value={key}>
                  {label} ({toNepaliNum(categoryCounts[key] || 0)})
                </option>
              ))}
            </select>

            <select
              aria-label="आधिकारिक शाखा वा वडा छान्नुहोस्"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              style={{ ...inputStyle, width: 'auto', minWidth: '230px', maxWidth: '300px', fontWeight: 700 }}
            >
              <option value="all">सबै आधिकारिक शाखा र वडा ({toNepaliNum(filterBranchOptions.length)})</option>
              {filterBranchOptions.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>

            {isFiltered && (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setBranchFilter('all');
                  setSearchTerm('');
                }}
                style={{
                  padding: '0.5rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #FCA5A5',
                  backgroundColor: '#FEF2F2',
                  color: '#B91C1C',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                फिल्टर रिसेट
              </button>
            )}
          </div>

          <div className="np-section-strip">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`np-section-chip${categoryFilter === 'all' ? ' active' : ''}`}
            >
              <span>सबै समाचार र सूचना</span>
              <span className="np-section-chip-count">{toNepaliNum(allPublicPool.length)}</span>
            </button>
            {(Object.entries(CATEGORY_LABELS) as [PublicNoticeCategory, string][])
              .filter(([key]) => (categoryCounts[key] || 0) > 0 || categoryFilter === key)
              .map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategoryFilter(key)}
                  className={`np-section-chip${categoryFilter === key ? ' active' : ''}`}
                >
                  <span>{label}</span>
                  <span className="np-section-chip-count">{toNepaliNum(categoryCounts[key] || 0)}</span>
                </button>
              ))}
          </div>
        </section>

        {/* ── 4. EDITORIAL FEATURED HERO (Lead Story + Latest Updates) ───── */}
        {!isPubLoading && featuredLeadItem && (
          <section className="np-hero-grid" aria-label="प्रमुख समाचार तथा ताजा अपडेट">
            {/* Lead Featured Story */}
            <article className="np-lead-card">
              {featuredLeadItem.coverImageUrl ? (
                <div className="np-lead-visual np-lead-visual--photo" onClick={() => openDetailModal(featuredLeadItem)}>
                  <img src={featuredLeadItem.coverImageUrl} alt={featuredLeadItem.title} />
                  <div className="np-lead-photo-overlay">
                    <div className="np-lead-badge-row">
                      <span className="np-lead-featured-tag">
                        <Megaphone size={13} /> प्रमुख सूचना / समाचार
                      </span>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          backgroundColor: CATEGORY_BADGE_STYLES[featuredLeadItem.category]?.bg || '#E0F2FE',
                          color: CATEGORY_BADGE_STYLES[featuredLeadItem.category]?.color || '#0369A1',
                          padding: '0.2rem 0.6rem',
                          borderRadius: '999px',
                        }}
                      >
                        {CATEGORY_LABELS[featuredLeadItem.category] || featuredLeadItem.category}
                      </span>
                    </div>
                    <h2 className="np-lead-headline">{featuredLeadItem.title}</h2>
                  </div>
                </div>
              ) : (
                <div className="np-lead-visual" onClick={() => openDetailModal(featuredLeadItem)} style={{ cursor: 'pointer' }}>
                  <div className="np-lead-badge-row">
                    <span className="np-lead-featured-tag">
                      <Megaphone size={13} /> प्रमुख सूचना / समाचार
                    </span>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          backgroundColor: CATEGORY_BADGE_STYLES[featuredLeadItem.category]?.bg || '#E0F2FE',
                          color: CATEGORY_BADGE_STYLES[featuredLeadItem.category]?.color || '#0369A1',
                          padding: '0.2rem 0.65rem',
                          borderRadius: '999px',
                        }}
                      >
                        {CATEGORY_LABELS[featuredLeadItem.category] || featuredLeadItem.category}
                      </span>
                      {featuredLeadItem.referenceNo && (
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, backgroundColor: 'rgba(255,255,255,0.18)', color: '#FFFFFF', padding: '0.2rem 0.6rem', borderRadius: '999px' }}>
                          {featuredLeadItem.referenceNo}
                        </span>
                      )}
                    </div>
                  </div>
                  <h2 className="np-lead-headline">{featuredLeadItem.title}</h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', flexWrap: 'wrap', fontSize: '0.78rem', color: '#DBEAFE', marginTop: '0.75rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Calendar size={13} /> {featuredLeadItem.publishedDateBs || 'भर्खरै'}
                    </span>
                    {featuredLeadItem.branchName && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Building2 size={13} /> {featuredLeadItem.branchName}
                      </span>
                    )}
                    {!featuredLeadItem.isExternalFeed && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Eye size={13} /> {toNepaliNum(featuredLeadItem.viewCount)} पटक हेरिएको
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="np-lead-body">
                <p className="np-lead-summary">
                  {featuredLeadItem.summary || (featuredLeadItem.bodyContent || '').slice(0, 260)}
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', paddingTop: '0.65rem', borderTop: '1px solid #F1F5F9' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => openDetailModal(featuredLeadItem)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.52rem 1.05rem',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#19478C',
                        color: '#FFFFFF',
                        fontWeight: 800,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                      }}
                    >
                      पूरा समाचार / सूचना पढ्नुहोस् <ArrowRight size={14} />
                    </button>
                    {featuredLeadItem.actionUrl && featuredLeadItem.actionUrl !== '/notices' && (
                      <Link
                        to={featuredLeadItem.actionUrl}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.52rem 0.9rem',
                          borderRadius: '8px',
                          border: '1px solid #86EFAC',
                          backgroundColor: '#ECFDF5',
                          color: '#065F46',
                          fontWeight: 800,
                          fontSize: '0.8rem',
                          textDecoration: 'none',
                        }}
                      >
                        सम्बन्धित पोर्टल / आवेदन <ExternalLink size={13} />
                      </Link>
                    )}
                    {featuredLeadItem.attachmentUrl && (
                      <a
                        href={featuredLeadItem.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.52rem 0.85rem',
                          borderRadius: '8px',
                          border: '1px solid #CBD5E1',
                          backgroundColor: '#F8FAFC',
                          color: '#0F172A',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          textDecoration: 'none',
                        }}
                      >
                        <FileText size={14} /> PDF
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(featuredLeadItem)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.45rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      backgroundColor: '#FFFFFF',
                      color: '#475569',
                      fontWeight: 700,
                      fontSize: '0.76rem',
                      cursor: 'pointer',
                    }}
                  >
                    <Share2 size={13} />
                    {copiedId === featuredLeadItem.id ? 'लिङ्क कपी भयो ✓' : 'सेयर'}
                  </button>
                </div>
              </div>
            </article>

            {/* Right: Numbered Latest News & Notices Column */}
            <aside className="np-latest-panel">
              <div className="np-panel-header">
                <h2>
                  <Clock size={16} color="#DC143C" /> ताजा अपडेट (भर्खरै प्रकाशित)
                </h2>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#19478C' }}>
                  पछिल्ला {toNepaliNum(latestSidebarItems.length)}
                </span>
              </div>
              <div className="np-latest-list">
                {latestSidebarItems.map((it, idx) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => openDetailModal(it)}
                    className="np-latest-item"
                  >
                    <span className="np-latest-num">{toNepaliNum(idx + 1)}</span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="np-latest-title">{it.title}</div>
                      <div className="np-latest-meta">
                        <span
                          style={{
                            fontSize: '0.67rem',
                            fontWeight: 800,
                            backgroundColor: CATEGORY_BADGE_STYLES[it.category]?.bg || '#E0F2FE',
                            color: CATEGORY_BADGE_STYLES[it.category]?.color || '#0369A1',
                            padding: '0.08rem 0.45rem',
                            borderRadius: '999px',
                          }}
                        >
                          {CATEGORY_LABELS[it.category] || it.category}
                        </span>
                        <span>{it.publishedDateBs || 'भर्खरै'}</span>
                        {it.branchName && <span>• {it.branchName}</span>}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </aside>
          </section>
        )}

        {/* ── 5. MAIN MAGAZINE FEED + SIDEBAR ────────────────────────────── */}
        <section className="np-magazine-grid">
          {/* Left: Editorial News Feed */}
          <div>
            <div className="np-section-heading">
              <h2>
                <Newspaper size={18} color="#19478C" />
                {categoryFilter !== 'all'
                  ? CATEGORY_LABELS[categoryFilter as PublicNoticeCategory] || 'छानिएका सूचना तथा समाचार'
                  : 'सम्पूर्ण सूचना, समाचार तथा गतिविधिहरू'}
              </h2>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B' }}>
                जम्मा {toNepaliNum(items.length)} अभिलेख
              </span>
            </div>

            {isPubLoading ? (
              <div style={{ ...cardStyle, padding: '2.5rem', textAlign: 'center', color: '#64748B', fontWeight: 700 }}>
                सूचना तथा समाचार लोड हुँदैछ...
              </div>
            ) : paginatedFeedItems.length === 0 ? (
              <div style={{ ...cardStyle, padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
                {featuredLeadItem
                  ? 'अन्य अतिरिक्त सूचना हाल प्रकाशित भएका छैनन् — माथिको प्रमुख सूचना हेर्नुहोस्।'
                  : 'खोज वा छानिएको वर्गअनुसार कुनै सूचना वा समाचार फेला परेन।'}
              </div>
            ) : (
              <>
                <div className="np-story-list">
                  {paginatedFeedItems.map((it) => {
                    const catStyle = CATEGORY_BADGE_STYLES[it.category] || { bg: '#E0F2FE', color: '#0369A1', accent: '#19478C' };
                    return (
                      <article key={it.id} className="np-story-card">
                        {/* Left Thumbnail or Editorial Category Emblem */}
                        <div
                          className="np-story-thumb"
                          onClick={() => openDetailModal(it)}
                          style={
                            it.coverImageUrl
                              ? undefined
                              : { background: `linear-gradient(145deg, ${catStyle.bg} 0%, #FFFFFF 100%)` }
                          }
                        >
                          {it.coverImageUrl ? (
                            <img src={it.coverImageUrl} alt={it.title} />
                          ) : (
                            <>
                              <div
                                className="np-story-thumb-icon"
                                style={{ backgroundColor: '#FFFFFF', color: catStyle.accent, boxShadow: '0 4px 12px rgba(15,23,42,0.08)' }}
                              >
                                {getCategoryIcon(it.category, 24)}
                              </div>
                              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: catStyle.color }}>
                                {CATEGORY_LABELS[it.category] || it.category}
                              </span>
                              {it.referenceNo && (
                                <span style={{ fontSize: '0.67rem', fontWeight: 700, color: '#475569', marginTop: '0.25rem' }}>
                                  {it.referenceNo}
                                </span>
                              )}
                            </>
                          )}
                        </div>

                        {/* Right Editorial Body */}
                        <div className="np-story-content">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.35rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                              <span
                                style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 800,
                                  backgroundColor: catStyle.bg,
                                  color: catStyle.color,
                                  padding: '0.14rem 0.55rem',
                                  borderRadius: '999px',
                                }}
                              >
                                {CATEGORY_LABELS[it.category] || it.category}
                              </span>
                              {it.isBreakingTicker && (
                                <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: '#FEE2E2', color: '#B91C1C', padding: '0.12rem 0.48rem', borderRadius: '999px' }}>
                                  ताजा
                                </span>
                              )}
                              {it.isPinned && (
                                <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: '#FEF3C7', color: '#B45309', padding: '0.12rem 0.48rem', borderRadius: '999px', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                  <Pin size={10} /> पिन
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize: '0.73rem', fontWeight: 600, color: '#64748B', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                              <Calendar size={12} /> {it.publishedDateBs || 'भर्खरै'}
                            </span>
                          </div>

                          <h3 className="np-story-title" onClick={() => openDetailModal(it)}>
                            {it.title}
                          </h3>

                          <p className="np-story-excerpt">
                            {it.summary || (it.bodyContent || '').slice(0, 180)}
                          </p>

                          <div className="np-story-footer">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.74rem', color: '#64748B', flexWrap: 'wrap' }}>
                              {it.branchName && (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 700, color: '#334155' }}>
                                  <Building2 size={12} color="#19478C" /> {it.branchName}
                                </span>
                              )}
                              {!it.isExternalFeed && (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                  <Eye size={12} /> {toNepaliNum(it.viewCount)}
                                </span>
                              )}
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => openDetailModal(it)}
                                style={{
                                  padding: '0.38rem 0.78rem',
                                  borderRadius: '7px',
                                  border: 'none',
                                  backgroundColor: '#19478C',
                                  color: '#FFFFFF',
                                  fontWeight: 700,
                                  fontSize: '0.75rem',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                }}
                              >
                                पूरा पढ्नुहोस् <ArrowRight size={12} />
                              </button>
                              {it.actionUrl && it.actionUrl !== '/notices' && (
                                <Link
                                  to={it.actionUrl}
                                  style={{
                                    padding: '0.38rem 0.72rem',
                                    borderRadius: '7px',
                                    border: '1px solid #86EFAC',
                                    backgroundColor: '#ECFDF5',
                                    color: '#065F46',
                                    fontWeight: 700,
                                    fontSize: '0.75rem',
                                    textDecoration: 'none',
                                  }}
                                >
                                  पोर्टल / आवेदन →
                                </Link>
                              )}
                              {it.attachmentUrl && (
                                <a
                                  href={it.attachmentUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{
                                    padding: '0.38rem 0.68rem',
                                    borderRadius: '7px',
                                    border: '1px solid #CBD5E1',
                                    backgroundColor: '#F8FAFC',
                                    color: '#0F172A',
                                    fontWeight: 700,
                                    fontSize: '0.75rem',
                                    textDecoration: 'none',
                                  }}
                                >
                                  PDF
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="np-pagination">
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
                      पृष्ठ {toNepaliNum(safePage)} / {toNepaliNum(totalPages)}
                    </span>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          padding: '0.4rem 0.75rem',
                          borderRadius: '8px',
                          border: '1px solid #CBD5E1',
                          backgroundColor: safePage <= 1 ? '#F1F5F9' : '#FFFFFF',
                          color: safePage <= 1 ? '#94A3B8' : '#0F172A',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: safePage <= 1 ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <ChevronLeft size={14} /> अघिल्लो
                      </button>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          padding: '0.4rem 0.75rem',
                          borderRadius: '8px',
                          border: '1px solid #CBD5E1',
                          backgroundColor: safePage >= totalPages ? '#F1F5F9' : '#19478C',
                          color: safePage >= totalPages ? '#94A3B8' : '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: safePage >= totalPages ? 'not-allowed' : 'pointer',
                        }}
                      >
                        अर्को <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right: Editorial Sidebar Widgets */}
          <aside className="np-sidebar">
            {/* Widget 1: Important / Pinned Notices */}
            <div className="np-widget np-widget--crimson">
              <div className="np-panel-header">
                <h3>
                  <Pin size={15} color="#DC143C" /> अत्यन्त जरुरी तथा पिन सूचना
                </h3>
              </div>
              <div className="np-latest-list">
                {breakingItems.length === 0 ? (
                  <div style={{ padding: '1rem', fontSize: '0.8rem', color: '#64748B' }}>
                    हाल कुनै पिन सूचना छैन।
                  </div>
                ) : (
                  breakingItems.slice(0, 5).map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => openDetailModal(it)}
                      className="np-latest-item"
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="np-latest-title">{it.title}</div>
                        <div className="np-latest-meta">
                          <span>{it.publishedDateBs || 'भर्खरै'}</span>
                          {it.referenceNo && <span>• {it.referenceNo}</span>}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Widget 2: Category Directory with Live Counts */}
            <div className="np-widget np-widget--navy">
              <div className="np-panel-header">
                <h3>
                  <Archive size={15} color="#19478C" /> वर्गअनुसार सूचना सूची
                </h3>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`np-cat-index-btn${categoryFilter === 'all' ? ' active' : ''}`}
                >
                  <span>सबै सूचना तथा समाचार</span>
                  <span className="np-section-chip-count">{toNepaliNum(allPublicPool.length)}</span>
                </button>
                {(Object.entries(CATEGORY_LABELS) as [PublicNoticeCategory, string][]).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategoryFilter(key)}
                    className={`np-cat-index-btn${categoryFilter === key ? ' active' : ''}`}
                  >
                    <span>{label}</span>
                    <span className="np-section-chip-count">{toNepaliNum(categoryCounts[key] || 0)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Widget 3: Quick Citizen Portal Links */}
            <div className="np-widget np-widget--navy">
              <div className="np-panel-header">
                <h3>
                  <ExternalLink size={15} color="#19478C" /> सम्बन्धित नागरिक सेवाहरू
                </h3>
              </div>
              <div>
                <Link to="/recruitment" className="np-quick-service-link">
                  <span>कर्मचारी पदपूर्ति तथा नतिजा (e-Recruit)</span>
                  <ArrowRight size={14} color="#19478C" />
                </Link>
                <Link to="/procurement" className="np-quick-service-link">
                  <span>ई-बोलपत्र तथा सार्वजनिक खरिद</span>
                  <ArrowRight size={14} color="#19478C" />
                </Link>
                <Link to="/badapatra" className="np-quick-service-link">
                  <span>डिजिटल नागरिक बडापत्र</span>
                  <ArrowRight size={14} color="#19478C" />
                </Link>
                <Link to="/complaints" className="np-quick-service-link">
                  <span>गुनासो तथा सूचनाको हक (RTI)</span>
                  <ArrowRight size={14} color="#19478C" />
                </Link>
              </div>
            </div>
          </aside>
        </section>

        {/* ── NEWSPAPER ARTICLE READER MODAL ─────────────────────────────── */}
        {detailItem && (
          <div
            onClick={() => setDetailItem(null)}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15,23,42,0.72)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1350,
              padding: '1rem',
            }}
          >
            <article
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '14px',
                borderTop: '4px solid #DC143C',
                width: '100%',
                maxWidth: '820px',
                padding: '1.6rem 1.75rem',
                maxHeight: '92vh',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                boxShadow: '0 24px 54px rgba(15,23,42,0.35)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', paddingBottom: '0.85rem', borderBottom: '1px solid #E2E8F0' }}>
                <div>
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '0.45rem' }}>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        backgroundColor: CATEGORY_BADGE_STYLES[detailItem.category]?.bg || '#E0F2FE',
                        color: CATEGORY_BADGE_STYLES[detailItem.category]?.color || '#0369A1',
                        padding: '0.18rem 0.65rem',
                        borderRadius: '999px',
                      }}
                    >
                      {CATEGORY_LABELS[detailItem.category] || detailItem.category}
                    </span>
                    {detailItem.referenceNo && (
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, backgroundColor: '#F1F5F9', color: '#334155', padding: '0.16rem 0.55rem', borderRadius: '999px' }}>
                        {detailItem.referenceNo}
                      </span>
                    )}
                  </div>
                  <h2 style={{ margin: 0, fontSize: '1.38rem', fontWeight: 900, lineHeight: 1.35, color: '#0F172A' }}>
                    {detailItem.title}
                  </h2>
                  <div style={{ display: 'flex', gap: '0.9rem', flexWrap: 'wrap', marginTop: '0.5rem', fontSize: '0.78rem', color: '#64748B', fontWeight: 600 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Calendar size={13} color="#19478C" /> मिति: {detailItem.publishedDateBs || 'भर्खरै'}
                    </span>
                    {detailItem.branchName && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Building2 size={13} color="#19478C" /> {detailItem.branchName}
                      </span>
                    )}
                    {!detailItem.isExternalFeed && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Eye size={13} /> {toNepaliNum(detailItem.viewCount)} पटक हेरिएको
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="बन्द गर्नुहोस्"
                  onClick={() => setDetailItem(null)}
                  style={{ background: '#F1F5F9', border: 'none', borderRadius: '8px', padding: '0.45rem', cursor: 'pointer', color: '#334155' }}
                >
                  <X size={18} />
                </button>
              </div>

              {detailItem.coverImageUrl && (
                <img
                  src={detailItem.coverImageUrl}
                  alt={detailItem.title}
                  style={{ width: '100%', maxHeight: '360px', objectFit: 'cover', borderRadius: '10px', border: '1px solid #E2E8F0' }}
                />
              )}

              {detailItem.summary && detailItem.bodyContent && detailItem.summary !== detailItem.bodyContent && (
                <div style={{ padding: '0.85rem 1rem', backgroundColor: '#F8FAFC', borderLeft: '4px solid #19478C', borderRadius: '6px', fontSize: '0.92rem', fontWeight: 700, color: '#1E293B', lineHeight: 1.65 }}>
                  {detailItem.summary}
                </div>
              )}

              <div style={{ whiteSpace: 'pre-line', lineHeight: 1.85, fontSize: '0.96rem', color: '#1E293B' }}>
                {detailItem.bodyContent || detailItem.summary}
              </div>

              {detailItem.galleryImages?.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#334155', marginBottom: '0.45rem' }}>
                    फोटो ग्यालरी ({toNepaliNum(detailItem.galleryImages.length)})
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.6rem' }}>
                    {detailItem.galleryImages.map((g, i) => (
                      <a key={i} href={g} target="_blank" rel="noreferrer">
                        <img src={g} alt={`Gallery ${i + 1}`} style={{ width: '100%', height: '135px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #E2E8F0' }} />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', paddingTop: '0.85rem', borderTop: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                  {detailItem.attachmentUrl && (
                    <a
                      href={detailItem.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.05rem', borderRadius: '8px', backgroundColor: '#19478C', color: '#FFFFFF', fontWeight: 700, textDecoration: 'none', fontSize: '0.84rem' }}
                    >
                      <FileText size={15} /> संलग्न आधिकारिक PDF डाउनलोड / हेर्नुहोस्
                    </a>
                  )}
                  {detailItem.actionUrl && detailItem.actionUrl !== '/notices' && (
                    <Link
                      to={detailItem.actionUrl}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.05rem', borderRadius: '8px', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, textDecoration: 'none', fontSize: '0.84rem' }}
                    >
                      सम्बन्धित सेवा / अनलाइन आवेदन पोर्टल खोल्नुहोस् →
                    </Link>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(detailItem)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', color: '#1E293B', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                  >
                    <Share2 size={14} /> {copiedId === detailItem.id ? 'लिङ्क कपी भयो ✓' : 'लिङ्क कपी'}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#1E293B', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                  >
                    <Printer size={14} /> प्रिन्ट
                  </button>
                </div>
              </div>
            </article>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', padding: isPublic ? '1.2rem' : '0', maxWidth: '1260px', margin: '0 auto', color: '#0F172A' }}>
      {/* Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #1E3A8A 0%, #0F4C81 55%, #0369A1 100%)',
          color: '#FFFFFF',
          borderRadius: '16px',
          padding: '1.35rem 1.5rem',
          boxShadow: '0 10px 26px rgba(15, 76, 129, 0.22)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.8rem', alignItems: 'center' }}>
          <div>
            <span style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: '0.16rem 0.65rem', borderRadius: '999px', fontSize: '0.73rem', fontWeight: 800 }}>
              {isPublic ? 'एकीकृत सेवा प्रवाह, पदपूर्ति, खरिद, समाचार तथा गतिविधि केन्द्र' : 'Admin CMS — सम्पूर्ण पालिका सूचना संकलन तथा प्रकाशन केन्द्र'}
            </span>
            <h1 style={{ margin: '0.45rem 0 0', fontSize: '1.48rem', fontWeight: 800 }}>
              {headerPalika} — एकीकृत सूचना, सेवा प्रवाह, समाचार तथा गतिविधि पोर्टल
            </h1>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: '#DBEAFE' }}>
              सेवा प्रवाह जानकारी, कर्मचारी पदपूर्ति (e-Recruit), खरिद/तालिम सूचना, प्रेस विज्ञप्ति र पालिका गतिविधि एकै थलोमा संचित
            </p>
          </div>
          {!isPublic && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Link
                to="/tv-board"
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 0.95rem', borderRadius: '10px', border: '1px solid rgba(253,224,71,0.55)', backgroundColor: 'rgba(15,23,42,0.45)', color: '#FDE047', fontWeight: 800, fontSize: '0.8rem', textDecoration: 'none' }}
              >
                <Monitor size={15} /> TV Presentation बोर्ड
              </Link>
              <button
                type="button"
                onClick={() => syncSourcesMutation.mutate({ syncAll: true })}
                disabled={syncSourcesMutation.isPending}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 0.95rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.35)', backgroundColor: 'rgba(255,255,255,0.14)', color: '#FFFFFF', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <RefreshCw size={15} /> पदपूर्ति/खरिद/तालिम सिङ्क गर्नुहोस्
              </button>
              <button
                type="button"
                onClick={() => {
                  setForm((f) => ({
                    ...f,
                    category: categoryFilter !== 'all' ? (categoryFilter as PublicNoticeCategory) : 'service_delivery',
                  }));
                  setShowCreateModal(true);
                }}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.05rem', borderRadius: '10px', border: 'none', backgroundColor: '#10B981', color: '#FFFFFF', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer' }}
              >
                <Plus size={16} /> नयाँ सूचना / समाचार अपलोड
              </button>
            </div>
          )}
        </div>
      </div>

      {notice && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: '10px', border: `1px solid ${notice.type === 'success' ? '#86EFAC' : '#FCA5A5'}`, backgroundColor: notice.type === 'success' ? '#ECFDF5' : '#FEF2F2', color: notice.type === 'success' ? '#166534' : '#991B1B', fontWeight: 700, fontSize: '0.84rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}><X size={16} /></button>
        </div>
      )}

      {/* Admin 2-Tab Navigation Dock (Public shows unified list directly with Category & Branch Dropdowns) */}
      {!isPublic && (
        <div className="gov-tab-dock gov-tab-dock--2" role="tablist" aria-label="सूचना तथा समाचार व्यवस्थापन">
          <button
            type="button"
            role="tab"
            aria-selected={adminTab === 'all_notices'}
            onClick={() => setAdminTab('all_notices')}
            className={`gov-tab-btn${adminTab === 'all_notices' ? ' active' : ''}`}
          >
            <Bell size={16} />
            <span>१. सम्पूर्ण सूचना, समाचार र गतिविधि</span>
            <span className="gov-tab-badge">{allAdminItems.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={adminTab === 'sync_ticker'}
            onClick={() => setAdminTab('sync_ticker')}
            className={`gov-tab-btn${adminTab === 'sync_ticker' ? ' active' : ''}`}
          >
            <Archive size={16} />
            <span>२. एकीकृत स्रोत सिङ्क र Breaking Ticker व्यवस्थापन</span>
            <span className="gov-tab-badge">{tickerPinnedCount}</span>
          </button>
        </div>
      )}

      {/* ADMIN SYNC CANDIDATES PANEL (In Tab 4) */}
      {!isPublic && adminTab === 'sync_ticker' && (
        <div style={{ ...cardStyle, padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800 }}>अन्य मोड्युलबाट प्राप्त सार्वजनिक सूचनाहरू संचित गर्नुहोस्</h2>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.77rem', color: '#64748B' }}>
                कर्मचारी पदपूर्ति (e-Recruit), ई-खरिद, नागरिक तालिम र आधिकारिक परिपत्रहरू यहाँबाट एक क्लिकमै स्थायी रूपमा संचित र Ticker पिन गर्न सकिन्छ (नयाँ बाँकी: {unarchivedCount}):
              </p>
            </div>
            <button
              type="button"
              disabled={unarchivedCount === 0 || syncSourcesMutation.isPending}
              onClick={() => syncSourcesMutation.mutate({ syncAll: true })}
              style={{ padding: '0.48rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: unarchivedCount > 0 ? '#059669' : '#CBD5E1', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: unarchivedCount > 0 ? 'pointer' : 'not-allowed' }}
            >
              सबै नयाँ ({unarchivedCount}) संचित गर्नुहोस्
            </button>
          </div>
          {sourceCandidates.length > 0 && (
            <div style={{ overflowX: 'auto', maxHeight: '280px', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                <thead style={{ backgroundColor: '#F8FAFC', position: 'sticky', top: 0 }}>
                  <tr>
                    <th style={{ padding: '0.5rem', textAlign: 'left' }}>स्रोत / श्रेणी</th>
                    <th style={{ padding: '0.5rem', textAlign: 'left' }}>शीर्षक र विवरण</th>
                    <th style={{ padding: '0.5rem', textAlign: 'left' }}>सन्दर्भ कोड</th>
                    <th style={{ padding: '0.5rem', textAlign: 'right' }}>अवस्था / कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {sourceCandidates.map((c) => (
                    <tr key={c.id} style={{ borderTop: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '0.5rem', fontWeight: 700 }}>{CATEGORY_LABELS[c.category] || c.category}</td>
                      <td style={{ padding: '0.5rem' }}>
                        <div style={{ fontWeight: 700 }}>{c.title}</div>
                        <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{c.summary}</div>
                      </td>
                      <td style={{ padding: '0.5rem' }}>{c.referenceNo || '-'}</td>
                      <td style={{ padding: '0.5rem', textAlign: 'right' }}>
                        {c.alreadyArchived ? (
                          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                            <CheckCircle2 size={13} /> संचित भएको
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => c.sourceKey && syncSourcesMutation.mutate({ sourceKeys: [c.sourceKey] })}
                            style={{ padding: '0.3rem 0.65rem', borderRadius: '6px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', cursor: 'pointer' }}
                          >
                            यहाँ संचित गर्नुहोस्
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Unified Search, Notice Type & Official Branch/Ward Filter */}
      <div style={{ ...cardStyle, padding: '0.9rem 1.1rem', display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={14} style={{ position: 'absolute', left: '10px', top: '11px', color: '#64748B' }} />
          <input type="text" placeholder="शीर्षक, चलानी/विज्ञापन नं., शाखा वा विषय खोज्नुहोस्..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ ...inputStyle, paddingLeft: '2rem' }} />
        </div>
        <select
          aria-label="सूचनाको प्रकार छान्नुहोस्"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          style={{ ...inputStyle, width: 'auto', minWidth: '215px', maxWidth: '260px', fontWeight: 700 }}
        >
          <option value="all">सबै सूचनाका प्रकार</option>
          {(Object.entries(CATEGORY_LABELS) as [PublicNoticeCategory, string][]).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <select
          aria-label="आधिकारिक शाखा वा वडा छान्नुहोस्"
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          style={{ ...inputStyle, width: 'auto', minWidth: '230px', maxWidth: '300px', fontWeight: 700 }}
        >
          <option value="all">सबै आधिकारिक शाखा र वडा ({filterBranchOptions.length})</option>
          {filterBranchOptions.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
        {(categoryFilter !== 'all' || branchFilter !== 'all' || searchTerm.trim() !== '') && (
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('all');
              setBranchFilter('all');
              setSearchTerm('');
            }}
            style={{
              padding: '0.48rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#F8FAFC',
              color: '#1E293B',
              fontWeight: 700,
              fontSize: '0.78rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            फिल्टर रिसेट
          </button>
        )}
      </div>

      {/* Items List */}
      {(isPublic ? isPubLoading : isAdminLoading) ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>लोड हुँदैछ...</div>
      ) : items.length === 0 ? (
        <div style={{ ...cardStyle, padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
          हाल यस वर्गमा कुनै सूचना वा समाचार उपलब्ध छैन।
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: '0.95rem' }}>
          {items.map((it) => (
            <div key={it.id} style={{ ...cardStyle, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              {it.coverImageUrl && (
                <img src={it.coverImageUrl} alt={it.title} style={{ width: '100%', height: '165px', objectFit: 'cover', borderBottom: '1px solid #E2E8F0' }} />
              )}
              <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      backgroundColor: CATEGORY_BADGE_STYLES[it.category]?.bg || '#E0F2FE',
                      color: CATEGORY_BADGE_STYLES[it.category]?.color || '#0369A1',
                      padding: '0.16rem 0.55rem',
                      borderRadius: '999px',
                    }}
                  >
                    {CATEGORY_LABELS[it.category] || it.category}
                  </span>
                  <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                    {it.referenceNo && (
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#F1F5F9', color: '#334155', padding: '0.12rem 0.45rem', borderRadius: '999px' }}>
                        {it.referenceNo}
                      </span>
                    )}
                    {it.isBreakingTicker && (
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: '#FEE2E2', color: '#B91C1C', padding: '0.12rem 0.45rem', borderRadius: '999px' }}>
                        Ticker
                      </span>
                    )}
                  </div>
                </div>

                <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0F172A' }}>{it.title}</h3>
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569', flex: 1 }}>
                  {it.summary || (it.bodyContent || '').slice(0, 140)}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#64748B', paddingTop: '0.45rem', borderTop: '1px solid #E2E8F0' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Calendar size={12} /> {it.publishedDateBs || 'भर्खरै'} {it.branchName ? `• ${it.branchName}` : ''}
                  </span>
                  {!it.isExternalFeed && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Eye size={12} /> {it.viewCount}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <button type="button" onClick={() => openDetailModal(it)} style={{ padding: '0.35rem 0.7rem', borderRadius: '7px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                      पूरा हेर्नुहोस्
                    </button>
                    {it.actionUrl && it.actionUrl !== '/notices' && (
                      <Link to={it.actionUrl} style={{ padding: '0.35rem 0.7rem', borderRadius: '7px', border: '1px solid #86EFAC', backgroundColor: '#ECFDF5', color: '#065F46', fontWeight: 700, fontSize: '0.74rem', textDecoration: 'none' }}>
                        पोर्टल / आवेदन →
                      </Link>
                    )}
                    {it.attachmentUrl && (
                      <a href={it.attachmentUrl} target="_blank" rel="noreferrer" style={{ padding: '0.35rem 0.7rem', borderRadius: '7px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', color: '#0F172A', fontWeight: 700, fontSize: '0.74rem', textDecoration: 'none' }}>
                        PDF
                      </a>
                    )}
                  </div>

                  {!isPublic && (
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      <button
                        type="button"
                        title="Breaking Ticker पिन"
                        onClick={() => patchMutation.mutate({ id: it.id, payload: { isBreakingTicker: !it.isBreakingTicker } })}
                        style={{ padding: '0.3rem 0.48rem', borderRadius: '6px', border: '1px solid #E2E8F0', backgroundColor: it.isBreakingTicker ? '#FEF2F2' : '#FFFFFF', color: it.isBreakingTicker ? '#DC2626' : '#64748B', cursor: 'pointer' }}
                      >
                        <Megaphone size={13} />
                      </button>
                      <button
                        type="button"
                        title="शीर्षमा पिन गर्नुहोस्"
                        onClick={() => patchMutation.mutate({ id: it.id, payload: { isPinned: !it.isPinned } })}
                        style={{ padding: '0.3rem 0.48rem', borderRadius: '6px', border: '1px solid #E2E8F0', backgroundColor: it.isPinned ? '#FEF3C7' : '#FFFFFF', color: it.isPinned ? '#B45309' : '#64748B', cursor: 'pointer' }}
                      >
                        <Pin size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMutation.mutate(it.id)}
                        style={{ padding: '0.3rem 0.48rem', borderRadius: '6px', border: '1px solid #FECACA', backgroundColor: '#FEF2F2', color: '#DC2626', cursor: 'pointer' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* DETAIL MODAL */}
      {detailItem && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.68)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1350, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '760px', padding: '1.4rem', maxHeight: '92vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0369A1', backgroundColor: '#E0F2FE', padding: '0.15rem 0.5rem', borderRadius: '999px' }}>
                  {CATEGORY_LABELS[detailItem.category] || detailItem.category} • {detailItem.publishedDateBs}
                </span>
                <h2 style={{ margin: '0.35rem 0 0', fontSize: '1.2rem', fontWeight: 800 }}>{detailItem.title}</h2>
              </div>
              <button type="button" onClick={() => setDetailItem(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            {detailItem.coverImageUrl && (
              <img src={detailItem.coverImageUrl} alt={detailItem.title} style={{ width: '100%', maxHeight: '300px', objectFit: 'cover', borderRadius: '10px' }} />
            )}
            <p style={{ margin: 0, whiteSpace: 'pre-line', lineHeight: 1.7, fontSize: '0.9rem', color: '#1E293B' }}>
              {detailItem.bodyContent || detailItem.summary}
            </p>
            {detailItem.galleryImages?.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem' }}>
                {detailItem.galleryImages.map((g, i) => (
                  <img key={i} src={g} alt={`Gallery ${i + 1}`} style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #E2E8F0' }} />
                ))}
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              {detailItem.attachmentUrl && (
                <a href={detailItem.attachmentUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', borderRadius: '8px', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, textDecoration: 'none', fontSize: '0.84rem' }}>
                  <FileText size={15} /> संलग्न आधिकारिक PDF डाउनलोड / हेर्नुहोस्
                </a>
              )}
              {detailItem.actionUrl && detailItem.actionUrl !== '/notices' && (
                <Link to={detailItem.actionUrl} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', borderRadius: '8px', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, textDecoration: 'none', fontSize: '0.84rem' }}>
                  सम्बन्धित सेवा / अनलाइन आवेदन पोर्टल खोल्नुहोस् →
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADMIN CREATE MODAL */}
      {showCreateModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '680px', padding: '1.35rem', maxHeight: '92vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>नयाँ सूचना, सेवा प्रवाह वा गतिविधि संचित / प्रकाशन</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={labelStyle}>सूचनाको वर्ग / प्रकार*</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as PublicNoticeCategory })} style={inputStyle}>
                  <option value="service_delivery">सेवा प्रवाह सूचना (नागरिक सेवा)</option>
                  <option value="notice">आधिकारिक सूचना</option>
                  <option value="recruitment">कर्मचारी पदपूर्ति सूचना</option>
                  <option value="procurement">खरिद / बोलपत्र सूचना</option>
                  <option value="training">खुला नागरिक तालिम सूचना</option>
                  <option value="news">समाचार / अपडेट</option>
                  <option value="press_release">प्रेस विज्ञप्ति</option>
                  <option value="activity">पालिका गतिविधि (फोटो सहित)</option>
                  <option value="event">सार्वजनिक कार्यक्रम</option>
                  <option value="emergency">आपत्कालीन / सतर्कता सूचना</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>प्रकाशन मिति (वि.सं.)</label>
                <input type="text" value={form.publishedDateBs} onChange={(e) => setForm({ ...form, publishedDateBs: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>शीर्षक*</label>
                <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>चलानी / विज्ञापन / सूचना नं.</label>
                <input type="text" value={form.referenceNo} onChange={(e) => setForm({ ...form, referenceNo: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>जारी गर्ने आधिकारिक शाखा वा वडा कार्यालय*</label>
                <select
                  value={form.branchName}
                  onChange={(e) => {
                    const selectedName = e.target.value;
                    const matched = officialBranches.find((b) => b.name === selectedName);
                    setForm({
                      ...form,
                      branchName: selectedName,
                      wardNo: matched?.type === 'ward' && matched.wardNumber ? Number(matched.wardNumber) : 0,
                    });
                  }}
                  style={inputStyle}
                >
                  {palikaBranches.length > 0 && (
                    <optgroup label="पालिका शाखाहरू">
                      {palikaBranches.map((b) => (
                        <option key={b.id} value={b.name}>{b.name}</option>
                      ))}
                    </optgroup>
                  )}
                  {wardBranches.length > 0 && (
                    <optgroup label="वडा कार्यालयहरू">
                      {wardBranches.map((b) => (
                        <option key={b.id} value={b.name}>{b.name}</option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>संक्षिप्त सारांश (Summary)</label>
                <input type="text" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>विस्तृत विवरण (Body)</label>
                <textarea rows={4} value={form.bodyContent} onChange={(e) => setForm({ ...form, bodyContent: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>सूचना / विज्ञप्ति PDF (.pdf/.jpg/.png)</label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'pdf')} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>कभर तस्बिर (.jpg/.png)</label>
                <input type="file" accept=".jpg,.jpeg,.png" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'cover')} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>गतिविधि ग्यालरी फोटो थप्नुहोस् ({form.galleryImages.length} संलग्न)</label>
                <input type="file" accept=".jpg,.jpeg,.png" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'gallery')} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '10px', padding: '0.75rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.55rem' }}>
                <div style={{ gridColumn: '1 / -1', fontSize: '0.78rem', fontWeight: 800, color: '#92400E', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Calendar size={14} /> कार्यक्रम समय तालिका र TV प्रदर्शन विवरण (ऐच्छिक — कार्यक्रम / गतिविधि / सूचनाका लागि)
                </div>
                <div>
                  <label style={labelStyle}>कार्यक्रम मिति (वि.सं.)</label>
                  <input type="text" placeholder="उदा. २०८३-०९-०५" value={form.eventDateBs} onChange={(e) => setForm({ ...form, eventDateBs: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>सुरु समय</label>
                  <input type="text" placeholder="उदा. बिहान १०:३० बजे" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>अन्त्य समय</label>
                  <input type="text" placeholder="उदा. दिउँसो ०२:०० बजे" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>स्थान / सभाहल</label>
                  <input type="text" placeholder="उदा. गाउँपालिका सभाहल" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} style={inputStyle} />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>आयोजक / संयोजक</label>
                  <input type="text" placeholder="उदा. स्वास्थ्य शाखा / वडा नं. ३" value={form.organizer} onChange={(e) => setForm({ ...form, organizer: e.target.value })} style={inputStyle} />
                </div>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#B91C1C' }}>
                <input type="checkbox" checked={form.isBreakingTicker} onChange={(e) => setForm({ ...form, isBreakingTicker: e.target.checked })} />
                मुख्यपृष्ठ “ताजा सूचना Ticker” मा देखाउनुहोस्
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#0F4C81' }}>
                <input type="checkbox" checked={form.isPinned} onChange={(e) => setForm({ ...form, isPinned: e.target.checked })} />
                सूचना पाटीको शीर्षमा पिन गर्नुहोस्
              </label>
              <label style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#047857' }}>
                <input type="checkbox" checked={form.showOnTv} onChange={(e) => setForm({ ...form, showOnTv: e.target.checked })} />
                कार्यालय TV Presentation Board (/tv-board) मा स्वतः प्रसारण गर्नुहोस्
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={() => setShowCreateModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>रद्द</button>
              <button type="button" disabled={createMutation.isPending} onClick={() => createMutation.mutate()} style={{ padding: '0.5rem 1.25rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>प्रकाशन र संचित गर्नुहोस्</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

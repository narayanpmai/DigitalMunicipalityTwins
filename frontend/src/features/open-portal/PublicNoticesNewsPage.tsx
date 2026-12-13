import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  Bell,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  Eye,
  FileText,
  GraduationCap,
  Megaphone,
  Newspaper,
  Pin,
  Plus,
  RefreshCw,
  Search,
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

type AdminTab = 'service' | 'announcements' | 'news_activity' | 'sync_ticker';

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
  const [publicCat, setPublicCat] = useState<string>(catParam);
  const [adminTab, setAdminTab] = useState<AdminTab>('service');
  const [wardFilter, setWardFilter] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [detailItem, setDetailItem] = useState<PublicNoticeNewsItem | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [form, setForm] = useState({
    category: 'service_delivery' as PublicNoticeCategory,
    referenceNo: '',
    title: '',
    summary: '',
    bodyContent: '',
    wardNo: 0,
    branchName: 'सेवा प्रवाह तथा सूचना शाखा',
    publishedDateBs: getNepalTodayBs(),
    expiryDateAd: '',
    attachmentUrl: '',
    coverImageUrl: '',
    galleryImages: [] as string[],
    isBreakingTicker: true,
    isPinned: false,
    publishStatus: 'published' as 'draft' | 'published' | 'archived',
  });

  const { data: pubData, isLoading: isPubLoading } = useQuery({
    queryKey: ['public-notices-public', tenantId, publicCat, wardFilter, searchTerm],
    queryFn: () =>
      publicNoticesApi.listPublic({
        category: publicCat !== 'all' ? publicCat : undefined,
        wardNo: wardFilter > 0 ? wardFilter : undefined,
        includeLinkedFeeds: true,
        search: searchTerm || undefined,
      }),
    enabled: isPublic,
  });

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
  const filteredAdminItems = allAdminItems.filter((it) => {
    if (adminTab === 'service') return it.category === 'service_delivery' || it.category === 'notice';
    if (adminTab === 'announcements') return ['recruitment', 'procurement', 'training', 'emergency'].includes(it.category);
    if (adminTab === 'news_activity') return ['news', 'press_release', 'activity', 'event'].includes(it.category);
    return it.isBreakingTicker || it.isPinned;
  });

  const items = isPublic ? pubData?.items || [] : filteredAdminItems;
  const sourceCandidates = candidatesData?.items || [];
  const unarchivedCount = sourceCandidates.filter((c) => !c.alreadyArchived).length;
  const headerPalika = isPublic ? pubData?.municipalityName || palikaName : palikaName;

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
                    category: adminTab === 'news_activity' ? 'news' : adminTab === 'announcements' ? 'recruitment' : 'service_delivery',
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

      {/* Navigation Tabs */}
      {isPublic ? (
        <div style={{ ...cardStyle, padding: '0.6rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.45rem' }}>
          {[
            { id: 'all', label: 'सबै सूचना', icon: Bell },
            { id: 'service_delivery', label: 'सेवा प्रवाह', icon: FileText },
            { id: 'recruitment', label: 'कर्मचारी पदपूर्ति', icon: Briefcase },
            { id: 'procurement', label: 'खरिद / बोलपत्र', icon: ShoppingCart },
            { id: 'training', label: 'नागरिक तालिम', icon: GraduationCap },
            { id: 'news', label: 'समाचार', icon: Newspaper },
            { id: 'activity', label: 'गतिविधि / फोटो', icon: Camera },
            { id: 'emergency', label: 'आपत्कालीन', icon: AlertTriangle },
          ].map((t) => {
            const Icon = t.icon;
            const active = publicCat === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setPublicCat(t.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', padding: '0.6rem 0.5rem', borderRadius: '10px', border: active ? '1.5px solid #0F4C81' : '1px solid #E2E8F0', backgroundColor: active ? '#0F4C81' : '#F8FAFC', color: active ? '#FFFFFF' : '#1E293B', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}>
                <Icon size={14} /> <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div style={{ ...cardStyle, padding: '0.65rem', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem' }}>
          {[
            { id: 'service' as AdminTab, label: '१. सेवा प्रवाह र आधिकारिक सूचना (PDF)', icon: FileText },
            { id: 'announcements' as AdminTab, label: '२. पदपूर्ति, खरिद, तालिम र आपत्कालीन सूचना', icon: Briefcase },
            { id: 'news_activity' as AdminTab, label: '३. समाचार, प्रेस विज्ञप्ति र गतिविधि ग्यालरी', icon: Camera },
            { id: 'sync_ticker' as AdminTab, label: '४. एकीकृत स्रोत सिङ्क र Breaking Ticker पिन', icon: Archive },
          ].map((t) => {
            const Icon = t.icon;
            const active = adminTab === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setAdminTab(t.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.68rem', borderRadius: '10px', border: active ? '1.5px solid #0F4C81' : '1px solid #E2E8F0', backgroundColor: active ? '#0F4C81' : '#F8FAFC', color: active ? '#FFFFFF' : '#1E293B', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
                <Icon size={16} /> <span>{t.label}</span>
              </button>
            );
          })}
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

      {/* Search & Ward Filter */}
      <div style={{ ...cardStyle, padding: '0.9rem 1.1rem', display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={14} style={{ position: 'absolute', left: '10px', top: '11px', color: '#64748B' }} />
          <input type="text" placeholder="शीर्षक, चलानी/विज्ञापन नं., शाखा वा विषय खोज्नुहोस्..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ ...inputStyle, paddingLeft: '2rem' }} />
        </div>
        {isPublic && (
          <select value={wardFilter} onChange={(e) => setWardFilter(Number(e.target.value))} style={{ ...inputStyle, width: '170px' }}>
            <option value={0}>समग्र पालिका (सबै वडा)</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => <option key={w} value={w}>वडा नं. {w}</option>)}
          </select>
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
                  <span style={{ fontSize: '0.7rem', fontWeight: 800, backgroundColor: it.category === 'recruitment' ? '#FEF3C7' : it.category === 'emergency' ? '#FEE2E2' : '#E0F2FE', color: it.category === 'recruitment' ? '#92400E' : it.category === 'emergency' ? '#B91C1C' : '#0369A1', padding: '0.15rem 0.5rem', borderRadius: '999px' }}>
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
                <label style={labelStyle}>सम्बन्धित शाखा / वडा</label>
                <select value={form.wardNo} onChange={(e) => setForm({ ...form, wardNo: Number(e.target.value) })} style={inputStyle}>
                  <option value={0}>समग्र पालिका</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => <option key={w} value={w}>वडा नं. {w}</option>)}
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
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#B91C1C' }}>
                <input type="checkbox" checked={form.isBreakingTicker} onChange={(e) => setForm({ ...form, isBreakingTicker: e.target.checked })} />
                मुख्यपृष्ठ “ताजा सूचना Ticker” मा देखाउनुहोस्
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#0F4C81' }}>
                <input type="checkbox" checked={form.isPinned} onChange={(e) => setForm({ ...form, isPinned: e.target.checked })} />
                सूचना पाटीको शीर्षमा पिन गर्नुहोस्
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

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  Bell,
  Calendar,
  Camera,
  Eye,
  FileText,
  Megaphone,
  Newspaper,
  Pin,
  Plus,
  Search,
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

type AdminTab = 'notice' | 'news' | 'activity' | 'ticker';

const CATEGORY_LABELS: Record<PublicNoticeCategory, string> = {
  notice: 'आधिकारिक सूचना',
  news: 'समाचार / अपडेट',
  press_release: 'प्रेस विज्ञप्ति',
  activity: 'पालिका गतिविधि',
  event: 'कार्यक्रम / समारोह',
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
  const [adminTab, setAdminTab] = useState<AdminTab>('notice');
  const [wardFilter, setWardFilter] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [detailItem, setDetailItem] = useState<PublicNoticeNewsItem | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [form, setForm] = useState({
    category: 'notice' as PublicNoticeCategory,
    referenceNo: '',
    title: '',
    summary: '',
    bodyContent: '',
    wardNo: 0,
    branchName: 'सूचना तथा प्रशासन शाखा',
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
        search: searchTerm || undefined,
      }),
    enabled: isPublic,
  });

  const { data: adminData, isLoading: isAdminLoading } = useQuery({
    queryKey: ['public-notices-admin', tenantId, searchTerm],
    queryFn: () => publicNoticesApi.listAdmin({ search: searchTerm || undefined }),
    enabled: !isPublic,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['public-notices-public'] });
    queryClient.invalidateQueries({ queryKey: ['public-notices-admin'] });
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
      setNotice({ type: 'success', text: 'नयाँ सूचना/समाचार सफलतापूर्वक प्रकाशित गरियो।' });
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
    if (isPublic) {
      try {
        const fresh = await publicNoticesApi.getPublicDetail(it.id);
        setDetailItem(fresh.item);
      } catch {
        // Keep initial snapshot
      }
    }
  };

  const allAdminItems = adminData?.items || [];
  const filteredAdminItems = allAdminItems.filter((it) => {
    if (adminTab === 'ticker') return it.isBreakingTicker || it.isPinned;
    if (adminTab === 'notice') return it.category === 'notice';
    if (adminTab === 'news') return it.category === 'news' || it.category === 'press_release';
    return it.category === 'activity' || it.category === 'event';
  });

  const items = isPublic ? pubData?.items || [] : filteredAdminItems;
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
              {isPublic ? 'आधिकारिक सूचना, समाचार तथा पालिका गतिविधि केन्द्र' : 'Admin CMS — सूचना, समाचार, विज्ञप्ति र गतिविधि अपलोड'}
            </span>
            <h1 style={{ margin: '0.45rem 0 0', fontSize: '1.48rem', fontWeight: 800 }}>
              {headerPalika} — सूचना, समाचार तथा गतिविधि प्रकाशन प्रणाली
            </h1>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: '#DBEAFE' }}>
              पालिकाका दैनिक सूचना (PDF), प्रेस विज्ञप्ति, ताजा समाचार Ticker र फोटो ग्यालरीसहित विकास गतिविधि व्यवस्थापन
            </p>
          </div>
          {!isPublic && (
            <button
              type="button"
              onClick={() => {
                setForm((f) => ({
                  ...f,
                  category: adminTab === 'news' ? 'news' : adminTab === 'activity' ? 'activity' : 'notice',
                }));
                setShowCreateModal(true);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.05rem', borderRadius: '10px', border: 'none', backgroundColor: '#10B981', color: '#FFFFFF', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer' }}
            >
              <Plus size={16} /> नयाँ सूचना / समाचार अपलोड
            </button>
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
        <div style={{ ...cardStyle, padding: '0.6rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.5rem' }}>
          {[
            { id: 'all', label: 'सबै प्रकाशन', icon: Bell },
            { id: 'notice', label: 'आधिकारिक सूचना', icon: FileText },
            { id: 'news', label: 'समाचार', icon: Newspaper },
            { id: 'press_release', label: 'प्रेस विज्ञप्ति', icon: Megaphone },
            { id: 'activity', label: 'गतिविधि / कार्यक्रम', icon: Camera },
          ].map((t) => {
            const Icon = t.icon;
            const active = publicCat === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setPublicCat(t.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.65rem', borderRadius: '10px', border: active ? '1.5px solid #0F4C81' : '1px solid #E2E8F0', backgroundColor: active ? '#0F4C81' : '#F8FAFC', color: active ? '#FFFFFF' : '#1E293B', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                <Icon size={15} /> <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div style={{ ...cardStyle, padding: '0.65rem', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem' }}>
          {[
            { id: 'notice' as AdminTab, label: '१. आधिकारिक सूचना तथा परिपत्र (PDF)', icon: FileText },
            { id: 'news' as AdminTab, label: '२. समाचार र प्रेस विज्ञप्ति', icon: Newspaper },
            { id: 'activity' as AdminTab, label: '३. पालिका गतिविधि र फोटो ग्यालरी', icon: Camera },
            { id: 'ticker' as AdminTab, label: '४. मुख्यपृष्ठ Breaking Ticker र पिन व्यवस्थापन', icon: Megaphone },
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

      {/* Search & Ward Filter */}
      <div style={{ ...cardStyle, padding: '0.9rem 1.1rem', display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={14} style={{ position: 'absolute', left: '10px', top: '11px', color: '#64748B' }} />
          <input type="text" placeholder="शीर्षक, चलानी नं. वा विषय खोज्नुहोस्..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ ...inputStyle, paddingLeft: '2rem' }} />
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
                  <span style={{ fontSize: '0.7rem', fontWeight: 800, backgroundColor: '#E0F2FE', color: '#0369A1', padding: '0.15rem 0.5rem', borderRadius: '999px' }}>
                    {CATEGORY_LABELS[it.category] || it.category}
                  </span>
                  <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                    {it.isBreakingTicker && (
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: '#FEE2E2', color: '#B91C1C', padding: '0.12rem 0.45rem', borderRadius: '999px' }}>
                        Ticker
                      </span>
                    )}
                    {!isPublic && (
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: it.publishStatus === 'published' ? '#DCFCE7' : '#F1F5F9', color: it.publishStatus === 'published' ? '#166534' : '#475569', padding: '0.12rem 0.45rem', borderRadius: '999px' }}>
                        {it.publishStatus}
                      </span>
                    )}
                  </div>
                </div>

                <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0F172A' }}>{it.title}</h3>
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569', flex: 1 }}>
                  {it.summary || (it.bodyContent || '').slice(0, 130)}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#64748B', paddingTop: '0.45rem', borderTop: '1px solid #E2E8F0' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Calendar size={12} /> {it.publishedDateBs || 'भर्खरै'} {it.wardNo > 0 ? `• वडा ${it.wardNo}` : '• समग्र पालिका'}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Eye size={12} /> {it.viewCount}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button type="button" onClick={() => openDetailModal(it)} style={{ padding: '0.35rem 0.7rem', borderRadius: '7px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                      पूरा हेर्नुहोस्
                    </button>
                    {it.attachmentUrl && (
                      <a href={it.attachmentUrl} target="_blank" rel="noreferrer" style={{ padding: '0.35rem 0.7rem', borderRadius: '7px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', color: '#0F172A', fontWeight: 700, fontSize: '0.74rem', textDecoration: 'none' }}>
                        PDF खोल्नुहोस्
                      </a>
                    )}
                  </div>

                  {!isPublic && (
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      <button
                        type="button"
                        title="Breaking Ticker पिन"
                        onClick={() => patchMutation.mutate({ id: it.id, payload: { isBreakingTicker: !it.isBreakingTicker } })}
                        style={{ padding: '0.3rem 0.48rem', borderRadius: '6px', border: '1px solid #E2E8F0', backgroundColor: it.isBreakingTicker ? '#FEF2F2' : '#FFFFFF', color: it.isBreakingTicker ? '#DC2626' : '#64748B', cursor: 'pointer', fontSize: '0.7rem', fontWeight: 700 }}
                      >
                        <Megaphone size={13} />
                      </button>
                      <button
                        type="button"
                        title="Pin माथि राख्नुहोस्"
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
                  {CATEGORY_LABELS[detailItem.category]} • {detailItem.publishedDateBs}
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
            {detailItem.attachmentUrl && (
              <div>
                <a href={detailItem.attachmentUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', borderRadius: '8px', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, textDecoration: 'none', fontSize: '0.84rem' }}>
                  <FileText size={15} /> संलग्न आधिकारिक PDF डाउनलोड / हेर्नुहोस्
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADMIN CREATE MODAL */}
      {showCreateModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '680px', padding: '1.35rem', maxHeight: '92vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>नयाँ सूचना, समाचार वा पालिका गतिविधि अपलोड</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={labelStyle}>प्रकार / वर्ग*</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as PublicNoticeCategory })} style={inputStyle}>
                  <option value="notice">आधिकारिक सूचना</option>
                  <option value="news">समाचार / अपडेट</option>
                  <option value="press_release">प्रेस विज्ञप्ति</option>
                  <option value="activity">पालिका गतिविधि (फोटो सहित)</option>
                  <option value="event">सार्वजनिक कार्यक्रम</option>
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
                <label style={labelStyle}>चलानी / सूचना नं.</label>
                <input type="text" value={form.referenceNo} onChange={(e) => setForm({ ...form, referenceNo: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>सम्बन्धित वडा / क्षेत्र</label>
                <select value={form.wardNo} onChange={(e) => setForm({ ...form, wardNo: Number(e.target.value) })} style={inputStyle}>
                  <option value={0}>समग्र पालिका</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => <option key={w} value={w}>वडा नं. {w}</option>)}
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>सारांश (Summary)</label>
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
              <button type="button" disabled={createMutation.isPending} onClick={() => createMutation.mutate()} style={{ padding: '0.5rem 1.25rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>प्रकाशन गर्नुहोस्</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

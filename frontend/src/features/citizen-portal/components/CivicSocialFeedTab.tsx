import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../../../api/client';
import { citizensApi } from '../../../api/citizens';
import { civicFeedApi, type CivicPostItem } from '../../../api/civicFeed';
import { representativesApi, type Representative } from '../../../api/representatives';
import { aiApi } from '../../../api/ai';
import { useTenant } from '../../../context/TenantContext';
import { useAuth } from '../../../context/AuthContext';
import { useTenantWards } from '../../../hooks/useTenantWards';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';
import {
  MessageSquare,
  Share2,
  Heart,
  Volume2,
  CheckCircle2,
  ShieldCheck,
  Building2,
  Send,
  Sparkles,
  Search,
  TrendingUp,
  Vote,
  ExternalLink,
  LogIn,
  Phone,
  Hammer,
  Coins,
  BarChart3,
  Trash2,
  Plus,
} from 'lucide-react';

const SUGGESTION_CATEGORIES = [
  { id: 'बजेट निर्माण सुझाव', label: '💰 बजेट निर्माण सुझाव', color: '#059669', bg: '#ecfdf5' },
  { id: 'विकास निर्माण सुझाव', label: '🏗️ विकास निर्माण सुझाव', color: '#0284c7', bg: '#eff6ff' },
  { id: 'टोल समस्या', label: '⚠️ टोल समस्या / गुनासो', color: '#d97706', bg: '#fffbeb' },
  { id: 'जनमत सर्वेक्षण', label: '📊 जनमत सर्वेक्षण', color: '#7c3aed', bg: '#f5f3ff' },
  { id: 'कृषि/हाटबजार', label: '🌱 कृषि / स्थानीय बजार', color: '#15803d', bg: '#f0fdf4' },
  { id: 'आधिकारिक सूचना', label: '📢 आधिकारिक सूचना', color: '#1e40af', bg: '#eef2ff' },
];

const DEVELOPMENT_SECTORS = [
  'पूर्वाधार विकास',
  'कृषि तथा पशुपन्छी',
  'खानेपानी तथा सरसफाइ',
  'शिक्षा तथा खेलकुद',
  'स्वास्थ्य तथा पोषण',
  'युवा, रोजगार तथा पर्यटन',
  'वन, वातावरण र विपद्',
  'सुशासन तथा सेवा',
];

const STATUS_BADGE_MAP: Record<string, { bg: string; color: string; border: string }> = {
  'योजनामा समावेश': { bg: '#dcfce7', color: '#166534', border: '#86efac' },
  'कार्यान्वयनमा': { bg: '#dbeafe', color: '#1e40af', border: '#93c5fd' },
  'जवाफ दिइयो': { bg: '#e0f2fe', color: '#0369a1', border: '#7dd3fc' },
  'समीक्षाधीन': { bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
  'विचाराधीन': { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' },
};

const STAFF_ROLE_SET = new Set(['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer', 'ward_chair', 'ward_secretary', 'staff', 'branch_officer']);

export interface CivicSocialFeedTabProps {
  quickIntent?: { nonce: number; category?: string; channel?: string } | null;
}

export const CivicSocialFeedTab: React.FC<CivicSocialFeedTabProps> = ({ quickIntent }) => {
  const queryClient = useQueryClient();
  const { tenantId, settings } = useTenant();
  const { user, isAuthenticated, login } = useAuth();
  const { wardNumbers } = useTenantWards();
  const isPanchpokhari =
    !tenantId ||
    tenantId === 'panchpokhari' ||
    tenantId === 'f07c2bcc-81ad-4e27-aeff-1a65f04e9f06';
  const palikaName =
    settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');

  const isStaffUser = Boolean(
    isAuthenticated && user?.role && STAFF_ROLE_SET.has(String(user.role).toLowerCase())
  );

  const [selectedChannel, setSelectedChannel] = useState<string>('all');
  const [selectedWardFilter, setSelectedWardFilter] = useState<number>(0);
  const [selectedSectorFilter, setSelectedSectorFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Create Post / Suggestion Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostCategory, setNewPostCategory] = useState<string>('बजेट निर्माण सुझाव');
  const [newPostSector, setNewPostSector] = useState<string>('पूर्वाधार विकास');
  const [newPostWard, setNewPostWard] = useState<number>(0);
  const [newBudgetHint, setNewBudgetHint] = useState('');
  const [newRelatedProject, setNewRelatedProject] = useState('');
  const [newAuthorName, setNewAuthorName] = useState('');
  const [pollOptionsText, setPollOptionsText] = useState('');

  // Comment & Official Status Moderation states
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [moderatingPost, setModeratingPost] = useState<CivicPostItem | null>(null);
  const [modStatus, setModStatus] = useState<string>('समीक्षाधीन');
  const [modResponse, setModResponse] = useState<string>('');

  // Login Modal
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginPhone, setLoginPhone] = useState('');
  const [loginSecret, setLoginSecret] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  useEffect(() => {
    if (!quickIntent) return;
    if (quickIntent.category) {
      setNewPostCategory(quickIntent.category);
      setIsCreateModalOpen(true);
    }
    if (quickIntent.channel) {
      setSelectedChannel(quickIntent.channel);
    }
  }, [quickIntent]);

  const { data: myCitizenData } = useQuery({
    queryKey: ['citizen-me-feed', tenantId, user?.id],
    queryFn: async () => {
      try {
        return await citizensApi.getMyProfile();
      } catch {
        return null;
      }
    },
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
    retry: false,
  });
  const myCitizen = myCitizenData?.citizen ?? null;

  const currentUser = myCitizen
    ? {
        name: myCitizen.fullName || myCitizen.fullNameEn || user?.fullName || 'नागरिक सदस्य',
        wardNo: myCitizen.wardNumber || 1,
        tole: myCitizen.tole || palikaName,
        code: myCitizen.citizenCode || 'नागरिक पोर्टल सदस्य',
        isVerified: true,
      }
    : isAuthenticated && user
      ? {
          name: user.fullName || user.email || 'प्रयोगकर्ता',
          wardNo: Number((user as any).ward_number || (user as any).ward_no) || 0,
          tole: palikaName,
          code: isStaffUser ? 'पालिका / वडा अधिकारी' : 'सक्रिय खाता',
          isVerified: true,
        }
      : {
          name: 'अतिथि नागरिक',
          wardNo: 0,
          tole: palikaName,
          code: 'खुला सहभागिता',
          isVerified: false,
        };

  const { data: feedRes, isLoading: isFeedLoading } = useQuery({
    queryKey: [
      'civic-feed-posts',
      tenantId,
      selectedChannel === 'ward' ? 'all' : selectedChannel,
      selectedChannel === 'ward' ? currentUser.wardNo || 1 : selectedWardFilter,
      selectedSectorFilter,
      searchQuery,
    ],
    queryFn: () =>
      civicFeedApi.listPosts({
        category: selectedChannel === 'ward' ? undefined : selectedChannel,
        ward:
          selectedChannel === 'ward'
            ? currentUser.wardNo || 1
            : selectedWardFilter > 0
              ? selectedWardFilter
              : undefined,
        sector: selectedSectorFilter !== 'all' ? selectedSectorFilter : undefined,
        search: searchQuery.trim() || undefined,
      }),
    staleTime: 15 * 1000,
  });

  const posts = feedRes?.items || [];
  const sectorBreakdown = feedRes?.sectorBreakdown || [];
  const ongoingProjects = feedRes?.ongoingProjects || [];

  const { data: munProfile } = useQuery({
    queryKey: ['municipality-profile-feed', tenantId],
    queryFn: async () => {
      try {
        const res = await api.get<any>('/municipality/profile');
        return res.data;
      } catch {
        return null;
      }
    },
    staleTime: 5 * 60 * 1000,
  });

  const { data: repsList = [] } = useQuery<Representative[]>({
    queryKey: ['civic-feed-reps', tenantId],
    queryFn: async () => {
      try {
        return await representativesApi.getAll({ isCurrent: true });
      } catch {
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
  });

  const invalidateFeed = () => {
    queryClient.invalidateQueries({ queryKey: ['civic-feed-posts'] });
  };

  const createPostMutation = useMutation({
    mutationFn: (payload: Parameters<typeof civicFeedApi.createPost>[0]) =>
      civicFeedApi.createPost(payload),
    onSuccess: () => {
      invalidateFeed();
      setIsCreateModalOpen(false);
      setNewPostTitle('');
      setNewPostContent('');
      setNewBudgetHint('');
      setNewRelatedProject('');
      setPollOptionsText('');
      toast.success('तपाईंको संवाद / सुझाव सफलतापूर्वक प्रकाशित भयो!');
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || e.message || 'पोस्ट सुरक्षित गर्न सकिएन।'),
  });

  const likeMutation = useMutation({
    mutationFn: (postId: string) => civicFeedApi.toggleLike(postId),
    onSuccess: () => invalidateFeed(),
  });

  const voteMutation = useMutation({
    mutationFn: ({ postId, idx }: { postId: string; idx: number }) =>
      civicFeedApi.votePoll(postId, idx),
    onSuccess: () => {
      invalidateFeed();
      toast.success('तपाईंको अमूल्य मत सफलतापूर्वक दर्ता भयो!');
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || 'मतदान गर्न सकिएन।'),
  });

  const commentMutation = useMutation({
    mutationFn: ({ postId, text }: { postId: string; text: string }) =>
      civicFeedApi.addComment(postId, {
        content: text,
        authorName: currentUser.isVerified ? currentUser.name : 'नागरिक सदस्य',
        wardNo: currentUser.wardNo || 0,
      }),
    onSuccess: (_, vars) => {
      setCommentInputs((prev) => ({ ...prev, [vars.postId]: '' }));
      setExpandedComments((prev) => ({ ...prev, [vars.postId]: true }));
      invalidateFeed();
      toast.success('टिप्पणी थपियो!');
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || 'टिप्पणी पठाउन सकिएन।'),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      postId,
      officialStatus,
      officialResponse,
    }: {
      postId: string;
      officialStatus: string;
      officialResponse: string;
    }) => civicFeedApi.updateStatus(postId, { officialStatus, officialResponse }),
    onSuccess: () => {
      setModeratingPost(null);
      invalidateFeed();
      toast.success('आधिकारिक स्थिति र जवाफ अद्यावधिक गरियो।');
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || 'स्थिति अद्यावधिक गर्न सकिएन।'),
  });

  const deleteMutation = useMutation({
    mutationFn: (postId: string) => civicFeedApi.deletePost(postId),
    onSuccess: () => {
      invalidateFeed();
      toast.success('पोस्ट हटाइयो।');
    },
  });

  const handleCreatePostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostTitle.trim() || !newPostContent.trim()) return;
    const pollOpts =
      newPostCategory === 'जनमत सर्वेक्षण' && pollOptionsText.trim()
        ? pollOptionsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    createPostMutation.mutate({
      title: newPostTitle.trim(),
      content: newPostContent.trim(),
      category: newPostCategory,
      sector: newPostSector,
      wardNo: newPostWard,
      authorName: newAuthorName.trim() || (currentUser.isVerified ? currentUser.name : undefined),
      estimatedBudgetHint: newBudgetHint.trim() || undefined,
      relatedProjectName: newRelatedProject.trim() || undefined,
      pollOptions: pollOpts,
    });
  };

  const handleRealCitizenLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginPhone.trim() || !loginSecret.trim()) return;
    setIsLoggingIn(true);
    setLoginError('');
    try {
      const res: any = await api.post('/auth/citizen-login', {
        identifier: loginPhone.trim(),
        secret: loginSecret.trim(),
        tenant_subdomain: tenantId,
      });
      const data = res?.data || res;
      const token = data?.access_token || data?.token;
      if (token && data?.user) {
        login(data.user, token);
        setIsLoginModalOpen(false);
        setLoginSecret('');
      } else {
        setLoginError('प्रमाणीकरण टोकन प्राप्त भएन।');
      }
    } catch (err: any) {
      setLoginError(err?.response?.data?.detail || 'गलत मोबाइल नम्बर/इमेल वा पासवर्ड/PIN।');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const openSuggestionWithPreset = (category: string, projectName = '', ward = 0, sector = 'पूर्वाधार विकास') => {
    setNewPostCategory(category);
    setNewRelatedProject(projectName);
    setNewPostWard(ward);
    setNewPostSector(sector);
    setIsCreateModalOpen(true);
  };

  // Build dynamic representatives/focal contacts without fake hardcoded names
  const displayLeaders = (() => {
    const profileLeaders = Array.isArray(munProfile?.leaders)
      ? munProfile.leaders.filter(
          (l: any) =>
            l &&
            l.name &&
            !String(l.name).includes('प्रविष्ट गर्न बाँकी') &&
            !String(l.name).includes('नतोकिएको')
        )
      : [];
    if (profileLeaders.length > 0) return profileLeaders.slice(0, 6);
    if (repsList.length > 0) {
      return repsList.slice(0, 6).map((r) => ({
        name: r.name,
        role: r.designation || (r.wardNo ? `वडा अध्यक्ष (वडा नं. ${toNepaliDigits(r.wardNo)})` : 'जनप्रतिनिधि'),
        phone: r.phone || '',
      }));
    }
    return [];
  })();

  const maxSectorCount = Math.max(1, ...sectorBreakdown.map((s) => s.count));

  return (
    <div className="civic-feed-layout">
      <style>{`
        .civic-feed-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 340px;
          gap: 1.4rem;
          align-items: start;
        }
        @media (max-width: 980px) {
          .civic-feed-layout {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* ─── MAIN CIVIC DIALOGUE & BUDGET SUGGESTION STREAM ─── */}
      <div>
        {/* Quick Citizen Navigation Strip */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.6rem',
            marginBottom: '0.9rem',
            backgroundColor: '#ffffff',
            padding: '0.75rem 1rem',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a' }}>द्रुत सुझाव दर्ता:</span>
            <button
              type="button"
              onClick={() => openSuggestionWithPreset('बजेट निर्माण सुझाव')}
              style={{ padding: '5px 11px', borderRadius: '999px', border: '1px solid #a7f3d0', backgroundColor: '#ecfdf5', color: '#065f46', fontSize: '0.74rem', fontWeight: 800, cursor: 'pointer' }}
            >
              💰 बजेट प्राथमिकता सुझाव
            </button>
            <button
              type="button"
              onClick={() => openSuggestionWithPreset('विकास निर्माण सुझाव')}
              style={{ padding: '5px 11px', borderRadius: '999px', border: '1px solid #bae6fd', backgroundColor: '#eff6ff', color: '#0369a1', fontSize: '0.74rem', fontWeight: 800, cursor: 'pointer' }}
            >
              🏗️ विकास निर्माण प्रतिक्रिया
            </button>
            <button
              type="button"
              onClick={() => openSuggestionWithPreset('टोल समस्या')}
              style={{ padding: '5px 11px', borderRadius: '999px', border: '1px solid #fde68a', backgroundColor: '#fffbeb', color: '#92400e', fontSize: '0.74rem', fontWeight: 800, cursor: 'pointer' }}
            >
              ⚠️ टोल समस्या रिपोर्ट
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <Link
              to="/citizen-portal"
              style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0284c7', textDecoration: 'none', padding: '4px 10px', borderRadius: '8px', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd' }}
            >
              नागरिक सेवा पोर्टल →
            </Link>
            <Link
              to="/complaints"
              style={{ fontSize: '0.74rem', fontWeight: 700, color: '#059669', textDecoration: 'none', padding: '4px 10px', borderRadius: '8px', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0' }}
            >
              गुनासो दर्ता →
            </Link>
          </div>
        </div>

        {/* User Composer Card */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '1.15rem 1.25rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
            marginBottom: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 900,
                  fontSize: '1rem',
                }}
              >
                {currentUser.name.charAt(0)}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>{currentUser.name}</span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      fontSize: '0.68rem',
                      backgroundColor: currentUser.isVerified ? '#e0f2fe' : '#f1f5f9',
                      color: currentUser.isVerified ? '#0284c7' : '#475569',
                      padding: '2px 7px',
                      borderRadius: '10px',
                      fontWeight: 800,
                    }}
                  >
                    <ShieldCheck size={11} /> {currentUser.code}
                  </span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                  {currentUser.wardNo > 0 ? `वडा नं. ${toNepaliDigits(currentUser.wardNo)} • ` : ''}
                  {palikaName}
                </div>
              </div>
            </div>

            {isAuthenticated ? (
              <Link
                to="/citizen-portal"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  color: '#15803d',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                <ShieldCheck size={14} /> मेरो पोर्टल
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  backgroundColor: '#0284c7',
                  border: 'none',
                  color: '#ffffff',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                <LogIn size={14} /> नागरिक लगइन
              </button>
            )}
          </div>

          <div
            onClick={() => setIsCreateModalOpen(true)}
            style={{
              backgroundColor: '#f8fafc',
              border: '1.5px dashed #94a3b8',
              borderRadius: '12px',
              padding: '0.8rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              cursor: 'pointer',
              color: '#475569',
              fontSize: '0.84rem',
            }}
          >
            <span>तपाईंको टोल/वडाको विकास योजना, बजेट प्राथमिकता वा समस्या बारे सुझाव राख्नुहोस्...</span>
            <button
              type="button"
              style={{
                backgroundColor: '#0f4c81',
                color: '#ffffff',
                border: 'none',
                padding: '7px 14px',
                borderRadius: '8px',
                fontWeight: 800,
                fontSize: '0.76rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Plus size={14} /> सुझाव / संवाद लेख्नुहोस्
            </button>
          </div>
        </div>

        {/* Dynamic Filter & Search Toolbar */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '0.85rem 1rem',
            border: '1px solid #e2e8f0',
            marginBottom: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: '🌟 सबै संवाद' },
              { id: 'बजेट निर्माण सुझाव', label: '💰 बजेट सुझाव' },
              { id: 'विकास निर्माण सुझाव', label: '🏗️ विकास निर्माण' },
              { id: 'टोल समस्या', label: '⚠️ टोल समस्या' },
              { id: 'जनमत सर्वेक्षण', label: '📊 जनमत सर्वेक्षण' },
              { id: 'आधिकारिक सूचना', label: '📢 आधिकारिक सूचना' },
              ...(currentUser.wardNo > 0
                ? [{ id: 'ward', label: `📍 मेरो वडा (${toNepaliDigits(currentUser.wardNo)})` }]
                : []),
            ].map((ch) => {
              const active = selectedChannel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChannel(ch.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '999px',
                    border: active ? '1px solid #0284c7' : '1px solid #e2e8f0',
                    backgroundColor: active ? '#0284c7' : '#f8fafc',
                    color: active ? '#ffffff' : '#334155',
                    fontSize: '0.75rem',
                    fontWeight: active ? 800 : 600,
                    cursor: 'pointer',
                  }}
                >
                  {ch.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.55rem' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="विषय, आयोजना वा टोल खोज्नुहोस्..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '100%', height: '36px', paddingLeft: '32px', paddingRight: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.78rem', boxSizing: 'border-box' }}
              />
            </div>

            <select
              value={selectedWardFilter}
              onChange={(e) => setSelectedWardFilter(Number(e.target.value))}
              style={{ height: '36px', padding: '0 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.78rem', backgroundColor: '#ffffff' }}
            >
              <option value={0}>सबै वडाहरू (पालिका स्तर)</option>
              {wardNumbers.map((w) => (
                <option key={w} value={w}>
                  वडा नं. {toNepaliDigits(w)}
                </option>
              ))}
            </select>

            <select
              value={selectedSectorFilter}
              onChange={(e) => setSelectedSectorFilter(e.target.value)}
              style={{ height: '36px', padding: '0 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.78rem', backgroundColor: '#ffffff' }}
            >
              <option value="all">सबै विकास क्षेत्र (Sectors)</option>
              {DEVELOPMENT_SECTORS.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Posts Stream */}
        {isFeedLoading ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', backgroundColor: '#ffffff', borderRadius: '16px', color: '#64748b' }}>
            नागरिक संवाद र सुझावहरू लोड हुँदैछ...
          </div>
        ) : posts.length === 0 ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', backgroundColor: '#ffffff', borderRadius: '16px', border: '1px dashed #cbd5e1', color: '#475569' }}>
            छानिएको फिल्टरमा संवाद वा सुझाव फेला परेन। माथिको बटनबाट पहिलो सुझाव पठाउनुहोस्!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {posts.map((post) => {
              const isOfficial = post.authorType === 'official';
              const isExpanded = !!expandedComments[post.id];
              const badge = STATUS_BADGE_MAP[post.officialStatus] || STATUS_BADGE_MAP['विचाराधीन'];

              return (
                <article
                  key={post.id}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    padding: '1.2rem',
                    border: isOfficial ? '2px solid #bae6fd' : '1px solid #e2e8f0',
                    boxShadow: isOfficial ? '0 4px 15px rgba(2, 132, 199, 0.08)' : '0 2px 8px rgba(0,0,0,0.03)',
                  }}
                >
                  {/* Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.65rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '50%',
                          backgroundColor: isOfficial ? '#0284c7' : '#059669',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 900,
                          fontSize: '0.95rem',
                          flexShrink: 0,
                        }}
                      >
                        {isOfficial ? <Building2 size={20} /> : post.author.charAt(0)}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 900, color: '#0f172a' }}>
                            {post.author}
                          </h4>
                          <span style={{ fontSize: '0.65rem', backgroundColor: isOfficial ? '#e0f2fe' : '#f1f5f9', color: isOfficial ? '#0284c7' : '#475569', padding: '1px 7px', borderRadius: '999px', fontWeight: 800 }}>
                            {post.authorRole} {post.wardNo > 0 ? `(वडा ${toNepaliDigits(post.wardNo)})` : '(पालिका स्तर)'}
                          </span>
                          <span style={{ fontSize: '0.66rem', backgroundColor: badge.bg, color: badge.color, border: `1px solid ${badge.border}`, padding: '1px 8px', borderRadius: '999px', fontWeight: 800 }}>
                            {post.officialStatus}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px', flexWrap: 'wrap' }}>
                          <span>{post.timeAgo}</span>
                          <span>•</span>
                          <span style={{ color: '#0284c7', fontWeight: 700 }}>{post.category}</span>
                          <span>•</span>
                          <span style={{ color: '#059669', fontWeight: 700 }}>{post.sector}</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <button
                        type="button"
                        onClick={() => aiApi.speakNepali(`${post.title}। ${post.content}`)}
                        title="नेपाली आवाजमा सुन्नुहोस्"
                        style={{ backgroundColor: '#f1f5f9', border: 'none', color: '#475569', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Volume2 size={15} />
                      </button>
                      {isStaffUser && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setModeratingPost(post);
                              setModStatus(post.officialStatus || 'समीक्षाधीन');
                              setModResponse(post.officialResponse || '');
                            }}
                            style={{ padding: '4px 9px', borderRadius: '7px', border: '1px solid #bfdbfe', backgroundColor: '#eff6ff', color: '#1d4ed8', fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer' }}
                          >
                            स्थिति / जवाफ
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteMutation.mutate(post.id)}
                            title="हटाउनुहोस्"
                            style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', width: '30px', height: '30px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Title & Content */}
                  <h3 style={{ fontSize: '1.02rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.45rem 0', lineHeight: 1.38 }}>
                    {post.title}
                  </h3>
                  <p style={{ fontSize: '0.86rem', color: '#334155', lineHeight: 1.6, margin: '0 0 0.75rem 0', whiteSpace: 'pre-line' }}>
                    {post.content}
                  </p>

                  {(post.relatedProjectName || post.estimatedBudgetHint) && (
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                      {post.relatedProjectName && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '3px 9px', borderRadius: '6px' }}>
                          <Hammer size={12} /> सम्बन्धित योजना: {post.relatedProjectName}
                        </span>
                      )}
                      {post.estimatedBudgetHint && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#ecfdf5', color: '#065f46', padding: '3px 9px', borderRadius: '6px' }}>
                          <Coins size={12} /> अनुमानित लागत/लक्ष्य: {post.estimatedBudgetHint}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Official Palika Response Callout */}
                  {post.officialResponse && (
                    <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #86efac', borderLeft: '4px solid #16a34a', borderRadius: '10px', padding: '0.65rem 0.85rem', marginBottom: '0.8rem', fontSize: '0.8rem' }}>
                      <div style={{ fontWeight: 800, color: '#166534', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <CheckCircle2 size={14} /> आधिकारिक पालिका / शाखा प्रतिक्रिया {post.reviewedBy ? `(${post.reviewedBy})` : ''}:
                      </div>
                      <div style={{ color: '#14532d', lineHeight: 1.5 }}>{post.officialResponse}</div>
                    </div>
                  )}

                  {/* Poll */}
                  {post.pollData && (
                    <div style={{ backgroundColor: '#f8fafc', borderRadius: '12px', padding: '1rem', border: '1px solid #e2e8f0', marginBottom: '0.85rem' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.65rem', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <Vote size={16} color="#7c3aed" />
                        <span>{post.pollData.question}</span>
                        <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>
                          ({toNepaliDigits(post.pollData.totalVotes)} मत प्राप्त)
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                        {post.pollData.options.map((opt, idx) => {
                          const pct = post.pollData!.totalVotes > 0 ? Math.round((opt.votes / post.pollData!.totalVotes) * 100) : 0;
                          const isVoted = post.pollData!.userVotedOption === idx;
                          const locked = post.pollData!.userVotedOption !== undefined;
                          return (
                            <div
                              key={idx}
                              onClick={() => !locked && voteMutation.mutate({ postId: post.id, idx })}
                              style={{
                                position: 'relative',
                                backgroundColor: '#ffffff',
                                borderRadius: '8px',
                                border: isVoted ? '2px solid #7c3aed' : '1px solid #cbd5e1',
                                padding: '8px 12px',
                                cursor: locked ? 'default' : 'pointer',
                                overflow: 'hidden',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                              }}
                            >
                              <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct}%`, backgroundColor: isVoted ? 'rgba(124, 58, 237, 0.16)' : 'rgba(2, 132, 199, 0.08)', zIndex: 1, transition: 'width 0.35s ease' }} />
                              <span style={{ fontSize: '0.78rem', fontWeight: isVoted ? 800 : 600, color: '#0f172a', zIndex: 2 }}>
                                {opt.text} {isVoted && '✓ (तपाईंको मत)'}
                              </span>
                              <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#0284c7', zIndex: 2 }}>
                                {toNepaliDigits(pct)}% ({toNepaliDigits(opt.votes)})
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {post.actionLink && (
                    <div style={{ marginBottom: '0.75rem' }}>
                      <Link
                        to={post.actionLink.url}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#0284c7', color: '#ffffff', padding: '7px 14px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: 800, textDecoration: 'none' }}
                      >
                        <Sparkles size={14} /> {post.actionLink.label} <ExternalLink size={13} />
                      </Link>
                    </div>
                  )}

                  {/* Actions Bar */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '0.65rem', fontSize: '0.76rem', color: '#64748b' }}>
                    <button
                      type="button"
                      onClick={() => likeMutation.mutate(post.id)}
                      style={{ background: 'none', border: 'none', color: post.userLiked ? '#e11d48' : '#64748b', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      <Heart size={16} fill={post.userLiked ? '#e11d48' : 'none'} />
                      <span>{toNepaliDigits(post.likesCount)} समर्थन / मनपर्‍यो</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))}
                      style={{ background: 'none', border: 'none', color: '#0f4c81', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      <MessageSquare size={16} />
                      <span>{toNepaliDigits(post.comments.length)} छलफल / टिप्पणी</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (navigator.share) {
                          navigator.share({ title: post.title, text: post.content, url: window.location.href });
                        } else {
                          navigator.clipboard.writeText(window.location.href);
                          toast.success('लिङ्क कपी गरियो!');
                        }
                      }}
                      style={{ background: 'none', border: 'none', color: '#64748b', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      <Share2 size={16} /> सेयर
                    </button>
                  </div>

                  {/* Comments */}
                  {isExpanded && (
                    <div style={{ marginTop: '0.8rem', paddingTop: '0.8rem', borderTop: '1px solid #f1f5f9' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginBottom: '0.7rem' }}>
                        {post.comments.map((cm) => {
                          const isRep = cm.role === 'representative' || cm.role === 'official';
                          return (
                            <div
                              key={cm.id}
                              style={{
                                backgroundColor: isRep ? '#f0fdf4' : '#f8fafc',
                                border: isRep ? '1px solid #86efac' : '1px solid #e2e8f0',
                                borderRadius: '10px',
                                padding: '0.6rem 0.8rem',
                                fontSize: '0.78rem',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ fontWeight: 800, color: isRep ? '#166534' : '#0f172a' }}>{cm.author}</span>
                                  {isRep && (
                                    <span style={{ fontSize: '0.6rem', backgroundColor: '#22c55e', color: '#fff', padding: '1px 5px', borderRadius: '4px', fontWeight: 800 }}>
                                      ✓ आधिकारिक जवाफ
                                    </span>
                                  )}
                                </div>
                                <span style={{ fontSize: '0.65rem', color: '#64748b' }}>{cm.timeAgo}</span>
                              </div>
                              <div style={{ color: '#334155', lineHeight: 1.45 }}>{cm.text}</div>
                            </div>
                          );
                        })}
                      </div>

                      <div style={{ display: 'flex', gap: '0.45rem' }}>
                        <input
                          type="text"
                          placeholder="आफ्नो विचार, सुझाव वा प्रश्न लेख्नुहोस्..."
                          value={commentInputs[post.id] || ''}
                          onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && (commentInputs[post.id] || '').trim()) {
                              commentMutation.mutate({ postId: post.id, text: commentInputs[post.id].trim() });
                            }
                          }}
                          style={{ flex: 1, height: '36px', borderRadius: '8px', border: '1px solid #cbd5e1', padding: '0 10px', fontSize: '0.78rem' }}
                        />
                        <button
                          type="button"
                          disabled={commentMutation.isPending || !(commentInputs[post.id] || '').trim()}
                          onClick={() => commentMutation.mutate({ postId: post.id, text: (commentInputs[post.id] || '').trim() })}
                          style={{ backgroundColor: '#0284c7', color: '#ffffff', border: 'none', padding: '0 12px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Send size={13} /> पठाउनुहोस्
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* ─── RIGHT CIVIC DASHBOARD SIDEBAR ─── */}
      <aside style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* Sector Breakdown Widget */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.1rem', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.86rem', fontWeight: 900, color: '#0f172a', marginBottom: '0.75rem' }}>
            <BarChart3 size={16} color="#059669" />
            <span>विषयगत सुझाव विश्लेषण (बजेट र विकास)</span>
          </div>
          {sectorBreakdown.length === 0 ? (
            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>अझै सुझाव दर्ता भएका छैनन्।</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {sectorBreakdown.slice(0, 6).map((s) => {
                const widthPct = Math.round((s.count / maxSectorCount) * 100);
                return (
                  <div
                    key={s.sector}
                    onClick={() => setSelectedSectorFilter((prev) => (prev === s.sector ? 'all' : s.sector))}
                    style={{ cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, color: '#334155', marginBottom: '2px' }}>
                      <span>{s.sector}</span>
                      <span>{toNepaliDigits(s.count)}</span>
                    </div>
                    <div style={{ height: '7px', backgroundColor: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${widthPct}%`, height: '100%', backgroundColor: '#0284c7', borderRadius: '999px' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Ongoing Development Projects Feedback Widget */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.1rem', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.86rem', fontWeight: 900, color: '#0f172a' }}>
              <TrendingUp size={16} color="#0284c7" />
              <span>चालु विकास आयोजना (निगरानी)</span>
            </div>
            <Link to="/projects" style={{ fontSize: '0.7rem', color: '#0284c7', fontWeight: 700, textDecoration: 'none' }}>
              सबै →
            </Link>
          </div>

          {ongoingProjects.length === 0 ? (
            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>सञ्चालित योजना विवरण छिट्टै लोड हुनेछ।</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {ongoingProjects.map((pr) => (
                <div key={pr.id} style={{ paddingBottom: '0.55rem', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.35 }}>
                    {pr.name}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                    <span style={{ fontSize: '0.68rem', color: '#64748b' }}>
                      {pr.wardNumber > 0 ? `वडा ${toNepaliDigits(pr.wardNumber)} • ` : ''}
                      प्रगति: {toNepaliDigits(pr.progressPercent)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => openSuggestionWithPreset('विकास निर्माण सुझाव', pr.name, pr.wardNumber || 0, pr.sector || 'पूर्वाधार विकास')}
                      style={{ fontSize: '0.68rem', fontWeight: 800, color: '#059669', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '6px', padding: '2px 7px', cursor: 'pointer' }}
                    >
                      + प्रतिक्रिया दिनुहोस्
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Representatives */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.1rem', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 900, color: '#0f172a', marginBottom: '0.65rem' }}>
            👥 संवादमा जनप्रतिनिधि तथा फोकल पर्सन
          </div>
          {displayLeaders.length === 0 ? (
            <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
              {palikaName}को जनप्रतिनिधि विवरण छिट्टै अद्यावधिक हुनेछ।
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {displayLeaders.map((p: any, i: number) => {
                const hasPhone = p.phone && String(p.phone).trim() !== '-' && !String(p.phone).includes('प्रविष्ट गर्न बाँकी');
                return (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', padding: '4px 0' }}>
                    <div>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{p.name}</div>
                      <div style={{ fontSize: '0.66rem', color: '#64748b' }}>{p.role}</div>
                    </div>
                    {hasPhone && (
                      <a
                        href={`tel:${p.phone}`}
                        style={{ backgroundColor: '#f0fdf4', border: '1px solid #86efac', color: '#16a34a', width: '30px', height: '30px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
                        title={`कल गर्नुहोस् (${p.phone})`}
                      >
                        <Phone size={13} />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Civic Guidelines */}
        <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: '#ffffff', borderRadius: '16px', padding: '1.15rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.4rem' }}>
            <ShieldCheck size={19} color="#38bdf8" />
            <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 900 }}>नागरिक चौतारी मर्यादा</h4>
          </div>
          <p style={{ fontSize: '0.74rem', opacity: 0.9, lineHeight: 1.5, margin: 0 }}>
            यो {palikaName}को आधिकारिक नागरिक संवाद तथा बजेट सुझाव मञ्च हो। सभ्य भाषामा रचनात्मक विकास सुझाव, वडा समस्या र बजेट प्राथमिकता पठाउनुहोस्; सबै सुझावहरू सम्बन्धित शाखाले समीक्षा गरी योजनामा समावेश गर्न सक्छन्।
          </p>
        </div>
      </aside>

      {/* ─── CREATE SUGGESTION / DIALOGUE MODAL ─── */}
      {isCreateModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.62)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', maxWidth: '580px', width: '100%', maxHeight: '92vh', overflowY: 'auto', padding: '1.4rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ fontSize: '1.02rem', fontWeight: 900, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sparkles size={18} color="#0284c7" />
                <span>विकास, बजेट सुझाव वा सामाजिक संवाद लेख्नुहोस्</span>
              </div>
              <button type="button" onClick={() => setIsCreateModalOpen(false)} style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer' }}>✕</button>
            </div>

            <form onSubmit={handleCreatePostSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {!currentUser.isVerified && (
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>तपाईंको नाम (ऐच्छिक):</label>
                  <input
                    type="text"
                    placeholder="उदा. रामप्रसाद / टोल विकास संस्था"
                    value={newAuthorName}
                    onChange={(e) => setNewAuthorName(e.target.value)}
                    style={{ width: '100%', height: '38px', padding: '0 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', boxSizing: 'border-box' }}
                  />
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>विषय / शीर्षक *</label>
                <input
                  type="text"
                  required
                  placeholder="उदा. वडा नं. ३ मा सिँचाइ कुलो निर्माणका लागि बजेट प्राथमिकता..."
                  value={newPostTitle}
                  onChange={(e) => setNewPostTitle(e.target.value)}
                  style={{ width: '100%', height: '38px', padding: '0 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#334155' }}>प्रकार (Category)</label>
                  <select value={newPostCategory} onChange={(e) => setNewPostCategory(e.target.value)} style={{ width: '100%', height: '38px', padding: '0 8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.76rem' }}>
                    {SUGGESTION_CATEGORIES.filter((c) => isStaffUser || (c.id !== 'जनमत सर्वेक्षण' && c.id !== 'आधिकारिक सूचना')).map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#334155' }}>विकास क्षेत्र (Sector)</label>
                  <select value={newPostSector} onChange={(e) => setNewPostSector(e.target.value)} style={{ width: '100%', height: '38px', padding: '0 8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.76rem' }}>
                    {DEVELOPMENT_SECTORS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#334155' }}>वडा नं.</label>
                  <select value={newPostWard} onChange={(e) => setNewPostWard(Number(e.target.value))} style={{ width: '100%', height: '38px', padding: '0 8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.76rem' }}>
                    <option value={0}>सबै वडा (पालिका स्तर)</option>
                    {wardNumbers.map((w) => (
                      <option key={w} value={w}>वडा नं. {toNepaliDigits(w)}</option>
                    ))}
                  </select>
                </div>
              </div>

              {(newPostCategory === 'बजेट निर्माण सुझाव' || newPostCategory === 'विकास निर्माण सुझाव') && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#334155' }}>सम्बन्धित योजना (भएमा):</label>
                    <input
                      type="text"
                      list="civic-ongoing-projects"
                      placeholder="योजनाको नाम लेख्नुहोस्..."
                      value={newRelatedProject}
                      onChange={(e) => setNewRelatedProject(e.target.value)}
                      style={{ width: '100%', height: '36px', padding: '0 8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.76rem', boxSizing: 'border-box' }}
                    />
                    <datalist id="civic-ongoing-projects">
                      {ongoingProjects.map((p) => (
                        <option key={p.id} value={p.name} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#334155' }}>अनुमानित बजेट / आवश्यकता:</label>
                    <input
                      type="text"
                      placeholder="उदा. रु. ५ लाख / ५०० मिटर नाला"
                      value={newBudgetHint}
                      onChange={(e) => setNewBudgetHint(e.target.value)}
                      style={{ width: '100%', height: '36px', padding: '0 8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.76rem', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
              )}

              {isStaffUser && newPostCategory === 'जनमत सर्वेक्षण' && (
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#334155' }}>मतदान विकल्पहरू (प्रत्येक हरफमा १ विकल्प):</label>
                  <textarea
                    rows={3}
                    placeholder={'सडक स्तरोन्नति\nखानेपानी विस्तार\nकृषि अनुदान'}
                    value={pollOptionsText}
                    onChange={(e) => setPollOptionsText(e.target.value)}
                    style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.78rem', boxSizing: 'border-box' }}
                  />
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>विस्तृत विवरण *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="तपाईंको टोल/वडामा कस्तो विकास निर्माण वा बजेट प्राथमिकता आवश्यक छ, वा हाल चलिरहेको काममा के सुधार गर्नुपर्छ? प्रष्ट लेख्नुहोस्..."
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', boxSizing: 'border-box' }}
                />
              </div>

              <button
                type="submit"
                disabled={createPostMutation.isPending}
                style={{ backgroundColor: '#059669', color: '#ffffff', border: 'none', height: '42px', borderRadius: '8px', fontWeight: 800, fontSize: '0.86rem', cursor: 'pointer' }}
              >
                {createPostMutation.isPending ? 'प्रकाशित हुँदैछ...' : 'नागरिक चौतारीमा सुरक्षित तथा प्रकाशित गर्नुहोस्'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ─── OFFICIAL STATUS MODERATION MODAL (STAFF/ADMIN) ─── */}
      {moderatingPost && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', zIndex: 1050, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', maxWidth: '480px', width: '100%', padding: '1.35rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem', fontWeight: 900, color: '#0f172a' }}>
              आधिकारिक समीक्षा स्थिति र जवाफ अद्यावधिक
            </h3>
            <div style={{ fontSize: '0.78rem', color: '#475569', marginBottom: '0.75rem', fontWeight: 700 }}>
              {moderatingPost.title}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: 700 }}>स्थिति (Official Status):</label>
                <select value={modStatus} onChange={(e) => setModStatus(e.target.value)} style={{ width: '100%', height: '38px', borderRadius: '8px', border: '1px solid #cbd5e1', padding: '0 8px' }}>
                  <option value="विचाराधीन">विचाराधीन</option>
                  <option value="समीक्षाधीन">समीक्षाधीन</option>
                  <option value="योजनामा समावेश">योजनामा समावेश</option>
                  <option value="कार्यान्वयनमा">कार्यान्वयनमा</option>
                  <option value="जवाफ दिइयो">जवाफ दिइयो</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: 700 }}>पालिका / शाखाको आधिकारिक प्रतिक्रिया:</label>
                <textarea
                  rows={3}
                  value={modResponse}
                  onChange={(e) => setModResponse(e.target.value)}
                  placeholder="नागरिकको सुझावमाथि पालिका वा वडाको निर्णय/कारबाही विवरण लेख्नुहोस्..."
                  style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.8rem', boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" onClick={() => setModeratingPost(null)} style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', fontWeight: 700, cursor: 'pointer' }}>रद्द</button>
                <button
                  type="button"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate({ postId: moderatingPost.id, officialStatus: modStatus, officialResponse: modResponse })}
                  style={{ padding: '0.45rem 1.1rem', borderRadius: '8px', border: 'none', backgroundColor: '#0284c7', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
                >
                  सुरक्षित गर्नुहोस्
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── CITIZEN LOGIN MODAL ─── */}
      {isLoginModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', maxWidth: '400px', width: '100%', padding: '1.5rem', textAlign: 'center' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px auto' }}>
              <LogIn size={24} />
            </div>
            <h3 style={{ margin: '0 0 4px 0', fontSize: '1.1rem', fontWeight: 900, color: '#0f172a' }}>नागरिक सेवा पोर्टल लगइन</h3>
            <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0 0 1rem 0' }}>
              दर्ता भएको मोबाइल नम्बर वा इमेल र आफ्नो पासवर्ड/PIN प्रविष्ट गर्नुहोस्।
            </p>
            {loginError && (
              <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '0.75rem', fontWeight: 600, padding: '8px 10px', borderRadius: '8px', marginBottom: '0.75rem', textAlign: 'left' }}>
                {loginError}
              </div>
            )}
            <form onSubmit={handleRealCitizenLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', textAlign: 'left' }}>
              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: 700 }}>मोबाइल नम्बर वा इमेल:</label>
                <input type="text" required placeholder="98xxxxxxxx वा name@example.com" value={loginPhone} onChange={(e) => setLoginPhone(e.target.value)} style={{ width: '100%', height: '38px', padding: '0 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: 700 }}>पासवर्ड वा PIN:</label>
                <input type="password" required placeholder="आफ्नो पासवर्ड/PIN हाल्नुहोस्" value={loginSecret} onChange={(e) => setLoginSecret(e.target.value)} style={{ width: '100%', height: '38px', padding: '0 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }} />
              </div>
              <button type="submit" disabled={isLoggingIn} style={{ backgroundColor: '#0284c7', color: '#ffffff', border: 'none', height: '40px', borderRadius: '8px', fontWeight: 800, fontSize: '0.85rem', cursor: isLoggingIn ? 'wait' : 'pointer', marginTop: '0.5rem' }}>
                {isLoggingIn ? 'प्रमाणीकरण हुँदैछ...' : 'लगइन गर्नुहोस्'}
              </button>
              <div style={{ textAlign: 'center', fontSize: '0.74rem', color: '#475569', marginTop: '2px' }}>
                नयाँ नागरिक हुनुहुन्छ?{' '}
                <Link to="/register" onClick={() => setIsLoginModalOpen(false)} style={{ color: '#0284c7', fontWeight: 700 }}>यहाँ दर्ता गर्नुहोस्</Link>
              </div>
              <button type="button" onClick={() => { setIsLoginModalOpen(false); setLoginError(''); }} style={{ backgroundColor: 'transparent', border: 'none', color: '#64748b', fontSize: '0.75rem', cursor: 'pointer', textAlign: 'center' }}>
                रद्द गर्नुहोस्
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  Send,
  Inbox,
  Building2,
  HeartPulse,
  GraduationCap,
  CheckCircle2,
  Clock,
  Eye,
  Printer,
  RefreshCw,
  FileText,
  AlertTriangle,
  Plus,
  Search,
  Upload,
  MessageSquareReply,
  QrCode,
  ShieldCheck,
  X,
  Users,
  ArrowUpRight,
  Star,
  Archive,
  UserCheck,
  Mail,
  MessageSquare,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { CircularChatBox } from './components/CircularChatBox';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { useOfficialBranches } from '../../hooks/useOfficialBranches';
import QRCode from 'qrcode';
import { api } from '../../api/client';
import { publicNoticesApi } from '../../api/publicNotices';
import { useAuth } from '../../context/AuthContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { useWardScope } from '../../utils/wardScope';
import { NepaliDatePicker } from '../../components/common/NepaliDatePicker';
import {
  CentralDocumentSheet,
  printElement,
} from '../../components/common/CentralLetterhead';
import { toNepaliDigits } from '../../utils/nepaliDigits';
import { adToBs } from '../../utils/nepaliCalendar';

interface SubordinateUnit {
  id: string;
  unitType: 'ward_office' | 'health_post' | 'school' | 'service_center' | 'branch';
  unitCode: string;
  nameNp: string;
  wardNumber: number | null;
  headName: string;
  phone: string;
  email: string;
}

interface CircularItem {
  id: string;
  circularNo: string;
  chalaniNo: string;
  fiscalYear: string;
  issuedDateBs: string;
  issuedDateAd: string;
  circularType: 'circular' | 'urgent_directive' | 'notice' | 'report_request';
  priority: 'normal' | 'urgent' | 'confidential';
  subject: string;
  bodyHtml: string;
  attachmentUrl: string;
  targetAudience: string;
  targetUnitIds: string[];
  targetUserIds?: string[];
  senderBranch: string;
  issuedByName: string;
  replyRequired: boolean;
  replyDeadlineBs: string;
  qrToken: string;
  status: string;
  createdAt: string;
  stats: {
    totalTargeted: number;
    readCount: number;
    acknowledgedCount: number;
    repliedCount: number;
    pendingCount: number;
  };
  myReceipt?: DeliveryReceipt;
}

interface DeliveryReceipt {
  id: string;
  circularId: string;
  unitId: string;
  unitName: string;
  unitType: string;
  wardNumber: number | null;
  recipientUserId?: string;
  recipientEmail?: string;
  isStarred?: boolean;
  isArchived?: boolean;
  deliveryStatus: 'sent' | 'read' | 'acknowledged' | 'replied';
  readAt: string | null;
  readByName: string;
  acknowledgedAt: string | null;
  replyText: string;
  replyAttachmentUrl: string;
  replyChalaniNo: string;
  repliedAt: string | null;
  repliedByName: string;
}

interface RecipientOption {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  wardNumber: number | null;
  designation: string;
  department: string;
}

interface MyInboxItem extends CircularItem {
  receipt: DeliveryReceipt;
  isDirectPersonal: boolean;
}

interface MyInboxResponse {
  user: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    wardNumber: number | null;
  };
  summary: {
    total: number;
    unreadCount: number;
    directCount: number;
    starredCount: number;
    archivedCount: number;
  };
  items: MyInboxItem[];
}

interface UpwardLetter {
  id: string;
  unitId: string;
  unitName: string;
  unitType: string;
  wardNumber: number | null;
  letterNo: string;
  dartaNo: string;
  fiscalYear: string;
  sentDateBs: string;
  targetBranch: string;
  letterCategory: string;
  subject: string;
  bodyHtml: string;
  attachmentUrl: string;
  sentByName: string;
  status: string;
  palikaRemarks: string;
  createdAt: string;
}

const UNIT_TYPE_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  ward_office: { label: 'वडा कार्यालय', color: '#0284c7', bg: '#e0f2fe' },
  health_post: { label: 'स्वास्थ्य चौकी', color: '#dc2626', bg: '#fee2e2' },
  school: { label: 'विद्यालय', color: '#059669', bg: '#d1fae5' },
  branch: { label: 'पालिका शाखा', color: '#7c3aed', bg: '#ede9fe' },
  service_center: { label: 'सेवा केन्द्र', color: '#d97706', bg: '#fef3c7' },
  individual: { label: 'व्यक्तिगत कर्मचारी', color: '#0f766e', bg: '#ccfbf1' },
};

const CIRCULAR_TYPE_LABELS: Record<string, string> = {
  circular: 'आधिकारिक परिपत्र',
  urgent_directive: 'अति जरुरी निर्देशन',
  notice: 'जानकारी / सूचना',
  report_request: 'प्रतिवेदन माग',
};

const DELIVERY_STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  sent: { label: 'पठाइएको (नहेरिएको)', color: '#b45309', bg: '#fef3c7' },
  read: { label: 'हेरियो (Read)', color: '#0284c7', bg: '#e0f2fe' },
  acknowledged: { label: 'स्वीकृत (Acknowledged)', color: '#4f46e5', bg: '#e0e7ff' },
  replied: { label: 'जवाफ / प्रतिवेदन प्राप्त', color: '#059669', bg: '#d1fae5' },
};

export const CircularCorrespondencePage: React.FC = () => {
  const { user } = useAuth();
  const { activeFiscalYear } = useFiscalYear();
  const { assignedWard, isWardScopedUser, wardLabel } = useWardScope();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const isUnitStaffRole =
    isWardScopedUser ||
    user?.role === 'health_officer' ||
    user?.role === 'medical_officer' ||
    user?.role === 'education_officer';

  type CircularTab = 'dispatch' | 'chat' | 'my-inbox' | 'inbox' | 'upward' | 'units';
  const validTabs: CircularTab[] = ['dispatch', 'chat', 'my-inbox', 'inbox', 'upward', 'units'];
  const urlTab = searchParams.get('tab') as CircularTab | null;

  const [activeTab, setActiveTabState] = useState<CircularTab>(
    urlTab && validTabs.includes(urlTab) ? urlTab : isUnitStaffRole ? 'my-inbox' : 'dispatch'
  );
  const setActiveTab = (t: CircularTab) => {
    setActiveTabState(t);
    setSearchParams(t === 'dispatch' ? {} : { tab: t }, { replace: true });
  };
  useEffect(() => {
    if (urlTab && validTabs.includes(urlTab) && urlTab !== activeTab) {
      setActiveTabState(urlTab);
    }
  }, [urlTab]);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [myInboxFilter, setMyInboxFilter] = useState<'all' | 'direct' | 'unread' | 'starred' | 'archived'>('all');

  // Compose Circular / SMS Modal
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [formDeliveryMode, setFormDeliveryMode] = useState<'circular_only' | 'sms_only' | 'both'>('both');
  const [formSmsMessage, setFormSmsMessage] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formBody, setFormBody] = useState('');
  const [formType, setFormType] = useState<'circular' | 'urgent_directive' | 'notice' | 'report_request'>('circular');
  const [formPriority, setFormPriority] = useState<'normal' | 'urgent' | 'confidential'>('normal');
  const [formAudience, setFormAudience] = useState<'all_units' | 'all_wards' | 'all_health_posts' | 'all_schools' | 'custom' | 'individual'>('all_wards');
  const [formCustomUnits, setFormCustomUnits] = useState<string[]>([]);
  const [formCustomUsers, setFormCustomUsers] = useState<string[]>([]);
  const [recipientSearch, setRecipientSearch] = useState('');
  const { defaultBranchName, withCurrentOption } = useOfficialBranches();
  const [formBranch, setFormBranch] = useState('');
  const [formIssuedBs, setFormIssuedBs] = useState(() =>
    toNepaliDigits(adToBs(new Date().toISOString().slice(0, 10)) || '2083/01/01')
  );
  const [formReplyRequired, setFormReplyRequired] = useState(false);
  const [formPublishToPortal, setFormPublishToPortal] = useState(false);
  const [formDeadlineBs, setFormDeadlineBs] = useState('');
  const [formAttachment, setFormAttachment] = useState('');
  const [isUploadingFile, setIsUploadingFile] = useState(false);

  // Preview / Print & Compliance Modals
  const [previewCircular, setPreviewCircular] = useState<CircularItem | null>(null);
  const [previewQrUrl, setPreviewQrUrl] = useState('');
  const [complianceCircularId, setComplianceCircularId] = useState<string | null>(null);

  // Reply Modal
  const [replyTarget, setReplyTarget] = useState<CircularItem | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyChalaniNo, setReplyChalaniNo] = useState('');
  const [replyAttachment, setReplyAttachment] = useState('');

  // Upward Letter Modal
  const [showUpwardModal, setShowUpwardModal] = useState(false);
  const [upUnitId, setUpUnitId] = useState('');
  const [upBranch, setUpBranch] = useState('');
  const [upCategory, setUpCategory] = useState('मासिक प्रतिवेदन');

  useEffect(() => {
    if (!defaultBranchName) return;
    setFormBranch((prev) => prev || defaultBranchName);
    setUpBranch((prev) => prev || defaultBranchName);
  }, [defaultBranchName]);
  const [upSubject, setUpSubject] = useState('');
  const [upBody, setUpBody] = useState('');
  const [upAttachment, setUpAttachment] = useState('');

  // Fetch Subordinate Units
  const { data: units = [] } = useQuery<SubordinateUnit[]>({
    queryKey: ['circular-units'],
    queryFn: () => api.get('/circulars/units').then((r: any) => (Array.isArray(r) ? r : r?.data || [])),
  });

  // Fetch Individual Staff / Officer Recipients
  const { data: recipients = [] } = useQuery<RecipientOption[]>({
    queryKey: ['circular-recipients'],
    queryFn: () => api.get('/circulars/recipients').then((r: any) => (Array.isArray(r) ? r : r?.data || [])),
  });

  // Fetch Logged-in User's Individual Circular Inbox
  const { data: myInboxData, isLoading: isMyInboxLoading } = useQuery<MyInboxResponse>({
    queryKey: ['circular-my-inbox', activeFiscalYear, myInboxFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      params.set('filterMode', myInboxFilter);
      if (activeFiscalYear) params.set('fiscalYear', activeFiscalYear);
      return api.get(`/circulars/my-inbox?${params.toString()}`).then((r: any) => r?.data || r);
    },
  });

  // Auto-select unit when Ward User logs in
  useEffect(() => {
    if (units.length > 0 && selectedUnitId === 'all' && assignedWard) {
      const wardUnit = units.find((u) => u.unitType === 'ward_office' && u.wardNumber === assignedWard);
      if (wardUnit) {
        setSelectedUnitId(wardUnit.id);
        setUpUnitId(wardUnit.id);
      }
    } else if (units.length > 0 && !upUnitId) {
      setUpUnitId(units[0].id);
    }
  }, [units, assignedWard, selectedUnitId, upUnitId]);

  // Fetch Circulars
  const { data: circulars = [], isLoading: isCircularsLoading } = useQuery<CircularItem[]>({
    queryKey: ['circulars', activeFiscalYear, typeFilter, activeTab === 'inbox' ? selectedUnitId : 'all', unreadOnly],
    queryFn: () => {
      const params = new URLSearchParams();
      if (activeFiscalYear) params.set('fiscalYear', activeFiscalYear);
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (activeTab === 'inbox' && selectedUnitId !== 'all') params.set('targetUnit', selectedUnitId);
      if (activeTab === 'inbox' && unreadOnly) params.set('unreadOnly', 'true');
      return api.get(`/circulars?${params.toString()}`).then((r: any) => (Array.isArray(r) ? r : r?.data || []));
    },
  });

  // Fetch Compliance Detail
  const { data: complianceDetail, isLoading: isComplianceLoading } = useQuery<{
    circular: CircularItem;
    summary: { totalTargeted: number; readCount: number; acknowledgedCount: number; repliedCount: number; pendingCount: number; compliancePercent: number };
    receipts: DeliveryReceipt[];
  }>({
    queryKey: ['circular-compliance', complianceCircularId],
    queryFn: () => api.get(`/circulars/${complianceCircularId}/compliance`),
    enabled: !!complianceCircularId,
  });

  // Fetch Upward Letters
  const { data: upwardLetters = [] } = useQuery<UpwardLetter[]>({
    queryKey: ['circular-upward-letters'],
    queryFn: () => api.get('/circulars/upward-letters').then((r: any) => (Array.isArray(r) ? r : r?.data || [])),
  });

  // Generate QR code when preview modal opens
  useEffect(() => {
    if (previewCircular) {
      const payload = `Circular: ${previewCircular.circularNo}\nChalani: ${previewCircular.chalaniNo}\nToken: ${previewCircular.qrToken}\nSubject: ${previewCircular.subject}`;
      QRCode.toDataURL(payload, { width: 120, margin: 1 })
        .then(setPreviewQrUrl)
        .catch(() => setPreviewQrUrl(''));
    }
  }, [previewCircular]);

  // Mutations
  const syncUnitsMut = useMutation({
    mutationFn: () => api.post('/circulars/units/sync', {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['circular-units'] });
    },
  });

  const createCircularMut = useMutation({
    mutationFn: async (payload: any) => {
      const created: any = await api.post('/circulars', payload);
      const cid = created?.id || created?.data?.id;
      if (formPublishToPortal && cid) {
        try {
          await publicNoticesApi.publishFromCircular(cid);
        } catch {
          // Circular succeeded even if portal mirror fails
        }
      }
      return created;
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['circulars'] });
      queryClient.invalidateQueries({ queryKey: ['circular-my-inbox'] });
      queryClient.invalidateQueries({ queryKey: ['admin-navbar-alerts'] });
      queryClient.invalidateQueries({ queryKey: ['public-notices-public'] });
      queryClient.invalidateQueries({ queryKey: ['public-notices-admin'] });
      queryClient.invalidateQueries({ queryKey: ['home-public-notices'] });
      queryClient.invalidateQueries({ queryKey: ['home-public-ticker'] });
      if (res?.deliveryMode === 'sms_only') {
        toast.success(res?.message || `SMS पठाइयो (${res?.smsSentCount || 0})`);
      } else if (res?.smsNotified) {
        toast.success(`परिपत्र जारी भयो + ${res?.smsSentCount || 0} मोबाइलमा SMS अलर्ट पठाइयो!`);
      } else {
        toast.success('परिपत्र सफलतापूर्वक जारी भयो!');
      }
      setShowComposeModal(false);
      setFormSubject('');
      setFormBody('');
      setFormSmsMessage('');
      setFormDeliveryMode('both');
      setFormAttachment('');
      setFormPublishToPortal(false);
      setFormCustomUnits([]);
      setFormCustomUsers([]);
      setRecipientSearch('');
    },
  });

  const remindSmsMut = useMutation({
    mutationFn: (circularId: string) => api.post<any>(`/circulars/${circularId}/remind-sms`, {}),
    onSuccess: (res: any) => {
      toast.success(res?.message || 'नपढ्ने निकायहरूमा SMS रिमाइन्डर पठाइयो।');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'SMS रिमाइन्डर पठाउन समस्या आयो।');
    },
  });

  const markReadMut = useMutation({
    mutationFn: ({ id, acknowledge, receiptId }: { id: string; acknowledge: boolean; receiptId?: string }) =>
      api.post(`/circulars/${id}/mark-read`, {
        receiptId,
        unitId: !receiptId && selectedUnitId !== 'all' ? selectedUnitId : undefined,
        wardNumber: !receiptId ? assignedWard ?? undefined : undefined,
        acknowledge,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['circulars'] });
      queryClient.invalidateQueries({ queryKey: ['circular-my-inbox'] });
      queryClient.invalidateQueries({ queryKey: ['circular-compliance'] });
      queryClient.invalidateQueries({ queryKey: ['admin-navbar-alerts'] });
    },
  });

  const receiptFlagMut = useMutation({
    mutationFn: (payload: { id: string; receiptId: string; isStarred?: boolean; isArchived?: boolean }) =>
      api.post(`/circulars/${payload.id}/receipt-flags`, {
        receiptId: payload.receiptId,
        isStarred: payload.isStarred,
        isArchived: payload.isArchived,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['circular-my-inbox'] });
    },
  });

  const replyMut = useMutation({
    mutationFn: (payload: { id: string; replyText: string; replyChalaniNo: string; replyAttachmentUrl: string }) => {
      const recId = replyTarget?.myReceipt?.id || (replyTarget as MyInboxItem | null)?.receipt?.id;
      return api.post(`/circulars/${payload.id}/reply`, {
        receiptId: recId,
        unitId: !recId && selectedUnitId !== 'all' ? selectedUnitId : replyTarget?.myReceipt?.unitId,
        wardNumber: !recId ? assignedWard ?? undefined : undefined,
        replyText: payload.replyText,
        replyChalaniNo: payload.replyChalaniNo,
        replyAttachmentUrl: payload.replyAttachmentUrl,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['circulars'] });
      queryClient.invalidateQueries({ queryKey: ['circular-my-inbox'] });
      queryClient.invalidateQueries({ queryKey: ['circular-compliance'] });
      queryClient.invalidateQueries({ queryKey: ['admin-navbar-alerts'] });
      setReplyTarget(null);
      setReplyText('');
      setReplyChalaniNo('');
      setReplyAttachment('');
    },
  });

  const upwardMut = useMutation({
    mutationFn: (payload: any) => api.post('/circulars/upward-letter', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['circular-upward-letters'] });
      setShowUpwardModal(false);
      setUpSubject('');
      setUpBody('');
      setUpAttachment('');
    },
  });

  const handleFileUpload = async (file: File, onDone: (url: string) => void) => {
    setIsUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const token = localStorage.getItem('p5_token') || '';
      const res = await fetch('/api/v1/circulars/upload', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: fd,
      });
      const data = await res.json();
      if (data?.url) onDone(data.url);
    } finally {
      setIsUploadingFile(false);
    }
  };

  const filteredCirculars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return circulars;
    return circulars.filter(
      (c) =>
        c.subject.toLowerCase().includes(q) ||
        c.circularNo.toLowerCase().includes(q) ||
        c.senderBranch.toLowerCase().includes(q)
    );
  }, [circulars, searchQuery]);

  const summaryMetrics = useMemo(() => {
    const total = circulars.length;
    const totalTargets = circulars.reduce((s, c) => s + (c.stats?.totalTargeted || 0), 0);
    const totalReads = circulars.reduce((s, c) => s + (c.stats?.readCount || 0), 0);
    const pendingReplies = circulars.filter((c) => c.replyRequired && (c.stats?.repliedCount || 0) < (c.stats?.totalTargeted || 0)).length;
    const avgCompliance = totalTargets > 0 ? Math.round((totalReads / totalTargets) * 100) : 100;
    const wardCount = units.filter((u) => u.unitType === 'ward_office').length;
    const healthCount = units.filter((u) => u.unitType === 'health_post').length;
    return { total, avgCompliance, pendingReplies, wardCount, healthCount, totalUnits: units.length };
  }, [circulars, units]);

  const filteredMyInboxItems = useMemo(() => {
    const items = myInboxData?.items || [];
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'all' && item.circularType !== typeFilter) return false;
      if (!q) return true;
      return (
        item.subject.toLowerCase().includes(q) ||
        item.circularNo.toLowerCase().includes(q) ||
        item.senderBranch.toLowerCase().includes(q)
      );
    });
  }, [myInboxData, searchQuery, typeFilter]);

  const filteredRecipients = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    if (!q) return recipients;
    return recipients.filter((r) =>
      `${r.fullName} ${r.email} ${r.designation} ${r.department}`.toLowerCase().includes(q)
    );
  }, [recipients, recipientSearch]);

  const circularPagination = usePagination(filteredCirculars, 20, `${activeTab}-${searchQuery}`);
  const inboxPagination = usePagination(filteredMyInboxItems, 20, `${typeFilter}-${searchQuery}`);

  const handleOpenCircular = (circ: CircularItem | MyInboxItem) => {
    setPreviewCircular(circ);
    if (activeTab === 'my-inbox') {
      const rec = (circ as MyInboxItem).receipt;
      if (rec && rec.deliveryStatus === 'sent') {
        markReadMut.mutate({ id: circ.id, acknowledge: false, receiptId: rec.id });
      }
      return;
    }
    if (activeTab === 'inbox' && (!circ.myReceipt || circ.myReceipt.deliveryStatus === 'sent')) {
      markReadMut.mutate({ id: circ.id, acknowledge: false, receiptId: circ.myReceipt?.id });
    }
  };

  return (
    <div style={{ padding: '0.25rem 0', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Top Hero Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #003893 62%, #0284c7 100%)',
          borderRadius: '14px',
          padding: '1.25rem 1.5rem',
          color: '#ffffff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          boxShadow: '0 8px 24px rgba(0, 56, 147, 0.18)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
            <span style={{ backgroundColor: 'rgba(255,255,255,0.16)', padding: '2px 9px', borderRadius: '999px', fontSize: '0.73rem', fontWeight: 700 }}>
              अन्तर-निकाय डिजिटल पत्राचार प्रणाली
            </span>
            {wardLabel && (
              <span style={{ backgroundColor: '#fde047', color: '#0f172a', padding: '2px 9px', borderRadius: '999px', fontSize: '0.73rem', fontWeight: 800 }}>
                सक्रिय कार्यक्षेत्र: {wardLabel}
              </span>
            )}
          </div>
          <h1 style={{ margin: 0, fontSize: '1.38rem', fontWeight: 800, color: '#ffffff' }}>
            परिपत्र, सूचना तथा वडा/स्वास्थ्य चौकी चिठ्ठीपत्र आदानप्रदान
          </h1>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: '#cbd5e1' }}>
            पालिका केन्द्रबाट वडा कार्यालय, स्वास्थ्य चौकी र विद्यालयमा स्वचालित चलानीसहित परिपत्र जारी, Read-Receipt तथा कार्यान्वयन ट्र्याकिङ।
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowComposeModal(true)}
            style={{
              backgroundColor: '#fde047',
              color: '#0f172a',
              border: 'none',
              borderRadius: '8px',
              padding: '0.58rem 1rem',
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <Plus size={16} /> नयाँ परिपत्र जारी गर्नुहोस्
          </button>
          <button
            type="button"
            onClick={() => setShowUpwardModal(true)}
            style={{
              backgroundColor: 'rgba(255,255,255,0.16)',
              color: '#ffffff',
              border: '1px solid rgba(255,255,255,0.3)',
              borderRadius: '8px',
              padding: '0.58rem 1rem',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <ArrowUpRight size={16} /> पालिका केन्द्रमा पत्र पठाउनुहोस्
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
        <div className="dt-card" style={{ padding: '0.9rem 1rem', borderLeft: '4px solid #003893' }}>
          <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 700 }}>जारी कुल परिपत्र ({activeFiscalYear})</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>{toNepaliDigits(summaryMetrics.total)}</div>
        </div>
        <div className="dt-card" style={{ padding: '0.9rem 1rem', borderLeft: '4px solid #0284c7' }}>
          <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 700 }}>मातहतका एकाइ (वडा {toNepaliDigits(summaryMetrics.wardCount)} / स्वास्थ्य {toNepaliDigits(summaryMetrics.healthCount)})</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0284c7' }}>{toNepaliDigits(summaryMetrics.totalUnits)}</div>
        </div>
        <div className="dt-card" style={{ padding: '0.9rem 1rem', borderLeft: '4px solid #10b981' }}>
          <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 700 }}>अध्ययन / पठन दर (Read Compliance)</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669' }}>{toNepaliDigits(summaryMetrics.avgCompliance)}%</div>
        </div>
        <div className="dt-card" style={{ padding: '0.9rem 1rem', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 700 }}>जवाफ प्रतीक्षारत परिपत्र</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#d97706' }}>{toNepaliDigits(summaryMetrics.pendingReplies)}</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
          gap: '0.6rem',
        }}
      >
        {[
          { id: 'my-inbox', label: 'मेरो व्यक्तिगत इनबक्स', badge: myInboxData?.summary?.unreadCount || 0, icon: <UserCheck size={16} /> },
          { id: 'dispatch', label: 'पालिका परिपत्र र अनुगमन', icon: <Send size={16} /> },
          { id: 'chat', label: 'अन्तर-निकाय Chat Box', icon: <MessageSquare size={16} /> },
          { id: 'inbox', label: 'वडा / स्वास्थ्य चौकी इनबक्स', icon: <Inbox size={16} /> },
          { id: 'upward', label: `मातहतबाट प्राप्त पत्र (${toNepaliDigits(upwardLetters.length)})`, icon: <ArrowUpRight size={16} /> },
          { id: 'units', label: `अधीनस्थ निकाय (${toNepaliDigits(units.length)})`, icon: <Users size={16} /> },
        ].map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as CircularTab)}
              style={{
                padding: '0.72rem 0.9rem',
                borderRadius: '10px',
                border: active ? '1.5px solid #003893' : '1px solid #cbd5e1',
                backgroundColor: active ? '#003893' : '#ffffff',
                color: active ? '#ffffff' : '#1e293b',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.45rem',
                boxShadow: active ? '0 4px 12px rgba(0, 56, 147, 0.22)' : 'none',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                {t.icon}
                <span>{t.label}</span>
              </span>
              {typeof (t as any).badge === 'number' && (t as any).badge > 0 && (
                <span
                  style={{
                    backgroundColor: active ? '#fde047' : '#dc2626',
                    color: active ? '#0f172a' : '#ffffff',
                    borderRadius: '999px',
                    padding: '1px 7px',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                  }}
                >
                  {toNepaliDigits((t as any).badge)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* INTER-UNIT CHAT BOX TAB */}
      {activeTab === 'chat' && (
        <CircularChatBox
          onPromotedToCircular={() => {
            queryClient.invalidateQueries({ queryKey: ['circulars'] });
            setActiveTab('dispatch');
          }}
        />
      )}

      {/* Filter Bar */}
      {(activeTab === 'dispatch' || activeTab === 'inbox' || activeTab === 'my-inbox') && (
        <div className="dt-card" style={{ padding: '0.75rem 1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="परिपत्र नं., विषय वा शाखा खोज्नुहोस्..."
              style={{ width: '100%', padding: '0.45rem 0.75rem 0.45rem 2rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            style={{ padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
          >
            <option value="all">सबै प्रकारका परिपत्र</option>
            <option value="circular">आधिकारिक परिपत्र</option>
            <option value="urgent_directive">अति जरुरी निर्देशन</option>
            <option value="notice">जानकारी / सूचना</option>
            <option value="report_request">प्रतिवेदन माग</option>
          </select>

          {activeTab === 'inbox' && (
            <>
              <select
                value={selectedUnitId}
                onChange={(e) => setSelectedUnitId(e.target.value)}
                style={{ padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #0284c7', fontSize: '0.84rem', fontWeight: 600 }}
              >
                <option value="all">सबै एकाइ छान्नुहोस्</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nameNp} ({UNIT_TYPE_LABELS[u.unitType]?.label || u.unitType})
                  </option>
                ))}
              </select>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}>
                <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
                नपढिएका मात्र
              </label>
            </>
          )}
        </div>
      )}

      {/* TAB 0: PERSONAL / INDIVIDUAL INBOX */}
      {activeTab === 'my-inbox' && (
        <div className="dt-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingBottom: '0.65rem', borderBottom: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#e0f2fe', color: '#003893', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Mail size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0f172a' }}>
                  {myInboxData?.user?.fullName || user?.fullName || 'मेरो व्यक्तिगत परिपत्र इनबक्स'}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  {myInboxData?.user?.email || user?.email || ''} • प्रत्यक्ष मलाई तोकिएका र मेरो कार्यक्षेत्र ({wardLabel || 'पालिका केन्द्र'}) का परिपत्रहरू
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: `सबै (${toNepaliDigits(myInboxData?.summary?.total || 0)})` },
                { id: 'unread', label: `नपढिएका (${toNepaliDigits(myInboxData?.summary?.unreadCount || 0)})` },
                { id: 'direct', label: `प्रत्यक्ष मलाई (${toNepaliDigits(myInboxData?.summary?.directCount || 0)})` },
                { id: 'starred', label: `ताराङ्कित (${toNepaliDigits(myInboxData?.summary?.starredCount || 0)})` },
                { id: 'archived', label: `अभिलेख (${toNepaliDigits(myInboxData?.summary?.archivedCount || 0)})` },
              ].map((pill) => {
                const isSel = myInboxFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setMyInboxFilter(pill.id as any)}
                    style={{
                      padding: '0.35rem 0.72rem',
                      borderRadius: '999px',
                      border: isSel ? '1.5px solid #003893' : '1px solid #cbd5e1',
                      backgroundColor: isSel ? '#003893' : '#f8fafc',
                      color: isSel ? '#ffffff' : '#334155',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          {isMyInboxLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>व्यक्तिगत इनबक्स लोड हुँदैछ...</div>
          ) : filteredMyInboxItems.length === 0 ? (
            <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#64748b' }}>
              <Mail size={36} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>तपाईंको व्यक्तिगत इनबक्स खाली छ।</div>
              <div style={{ fontSize: '0.82rem', marginTop: '0.25rem' }}>
                "नयाँ परिपत्र जारी गर्नुहोस्" मा गएर व्यक्तिगत कर्मचारी वा तपाईंको वडा/एकाइमा परिपत्र पठाएपछि यहाँ देखिनेछ।
              </div>
            </div>
          ) : (
            inboxPagination.paginatedItems.map((c) => {
              const rec = c.receipt;
              const isUnread = rec.deliveryStatus === 'sent';
              const statusMeta = DELIVERY_STATUS_META[rec.deliveryStatus] || DELIVERY_STATUS_META.sent;

              return (
                <div
                  key={`${c.id}-${rec.id}`}
                  style={{
                    border: isUnread ? '1.5px solid #f59e0b' : '1px solid #e2e8f0',
                    backgroundColor: isUnread ? '#fffbeb' : '#ffffff',
                    borderRadius: '10px',
                    padding: '0.9rem 1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.85rem',
                  }}
                >
                  <div style={{ flex: '1 1 380px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                      <span style={{ backgroundColor: '#003893', color: '#ffffff', fontSize: '0.72rem', fontWeight: 800, padding: '2px 7px', borderRadius: '4px' }}>
                        च.नं. {c.chalaniNo || c.circularNo}
                      </span>
                      <span
                        style={{
                          backgroundColor: c.isDirectPersonal ? '#ccfbf1' : '#e0f2fe',
                          color: c.isDirectPersonal ? '#0f766e' : '#0369a1',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: '4px',
                        }}
                      >
                        {c.isDirectPersonal ? 'प्रत्यक्ष मलाई तोकिएको' : rec.unitName}
                      </span>
                      <span style={{ backgroundColor: statusMeta.bg, color: statusMeta.color, fontSize: '0.72rem', fontWeight: 700, padding: '2px 7px', borderRadius: '4px' }}>
                        {statusMeta.label}
                      </span>
                      {isUnread && (
                        <span style={{ backgroundColor: '#dc2626', color: '#ffffff', fontSize: '0.7rem', fontWeight: 800, padding: '2px 7px', borderRadius: '999px' }}>
                          नयाँ (Unread)
                        </span>
                      )}
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '0.96rem', color: '#0f172a' }}>{c.subject}</div>
                    <div style={{ fontSize: '0.77rem', color: '#64748b', marginTop: '0.2rem' }}>
                      प्रेषक: <strong>{c.senderBranch}</strong> ({c.issuedByName}) • मिति: {c.issuedDateBs}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      title={rec.isStarred ? 'तारा हटाउनुहोस्' : 'महत्त्वपूर्ण (Star) चिन्ह लगाउनुहोस्'}
                      onClick={() => receiptFlagMut.mutate({ id: c.id, receiptId: rec.id, isStarred: !rec.isStarred })}
                      style={{
                        backgroundColor: rec.isStarred ? '#fef3c7' : '#f8fafc',
                        border: '1px solid #cbd5e1',
                        color: rec.isStarred ? '#d97706' : '#64748b',
                        borderRadius: '7px',
                        padding: '0.4rem 0.55rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                      }}
                    >
                      <Star size={14} fill={rec.isStarred ? '#f59e0b' : 'none'} />
                    </button>

                    <button
                      type="button"
                      title={rec.isArchived ? 'इनबक्समा फर्काउनुहोस्' : 'अभिलेख (Archive) मा राख्नुहोस्'}
                      onClick={() => receiptFlagMut.mutate({ id: c.id, receiptId: rec.id, isArchived: !rec.isArchived })}
                      style={{
                        backgroundColor: rec.isArchived ? '#e0e7ff' : '#f8fafc',
                        border: '1px solid #cbd5e1',
                        color: rec.isArchived ? '#4f46e5' : '#64748b',
                        borderRadius: '7px',
                        padding: '0.4rem 0.55rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                      }}
                    >
                      <Archive size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenCircular(c)}
                      style={{
                        backgroundColor: '#eff6ff',
                        border: '1px solid #93c5fd',
                        color: '#1d4ed8',
                        borderRadius: '7px',
                        padding: '0.4rem 0.75rem',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      <Eye size={14} /> पत्र हेर्नुहोस् / प्रिन्ट
                    </button>

                    {(rec.deliveryStatus === 'sent' || rec.deliveryStatus === 'read') && (
                      <button
                        type="button"
                        onClick={() => markReadMut.mutate({ id: c.id, acknowledge: true, receiptId: rec.id })}
                        style={{
                          backgroundColor: '#0284c7',
                          border: 'none',
                          color: '#ffffff',
                          borderRadius: '7px',
                          padding: '0.4rem 0.75rem',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                        }}
                      >
                        <CheckCircle2 size={14} /> प्राप्त / पढेँ
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setReplyTarget(c)}
                      style={{
                        backgroundColor: '#059669',
                        border: 'none',
                        color: '#ffffff',
                        borderRadius: '7px',
                        padding: '0.4rem 0.75rem',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      <MessageSquareReply size={14} /> जवाफ / प्रतिवेदन
                    </button>
                  </div>
                </div>
              );
            })
          )}
          <Pagination
            currentPage={inboxPagination.currentPage}
            totalPages={inboxPagination.totalPages}
            totalItems={inboxPagination.totalItems}
            pageSize={inboxPagination.pageSize}
            startIndex={inboxPagination.startIndex}
            endIndex={inboxPagination.endIndex}
            onPageChange={inboxPagination.setCurrentPage}
            onPageSizeChange={inboxPagination.setPageSize}
          />
        </div>
      )}

      {/* TAB 1 & TAB 2: Circulars List */}
      {(activeTab === 'dispatch' || activeTab === 'inbox') && (
        <div className="dt-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {isCircularsLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>परिपत्र विवरण लोड हुँदैछ...</div>
          ) : filteredCirculars.length === 0 ? (
            <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#64748b' }}>
              <FileText size={36} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>हाल कुनै परिपत्र फेला परेन।</div>
              <div style={{ fontSize: '0.82rem', marginTop: '0.25rem' }}>
                माथिको "नयाँ परिपत्र जारी गर्नुहोस्" बटनबाट वडा वा स्वास्थ्य चौकीमा परिपत्र पठाउन सक्नुहुन्छ।
              </div>
            </div>
          ) : (
            circularPagination.paginatedItems.map((c) => {
              const receipt = c.myReceipt;
              const isUnread = activeTab === 'inbox' && (!receipt || receipt.deliveryStatus === 'sent');
              const pct = c.stats?.totalTargeted > 0 ? Math.round((c.stats.readCount / c.stats.totalTargeted) * 100) : 0;

              return (
                <div
                  key={c.id}
                  style={{
                    border: isUnread ? '1.5px solid #f59e0b' : '1px solid #e2e8f0',
                    backgroundColor: isUnread ? '#fffbeb' : '#ffffff',
                    borderRadius: '10px',
                    padding: '0.9rem 1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.85rem',
                  }}
                >
                  <div style={{ flex: '1 1 380px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                      <span style={{ backgroundColor: '#003893', color: '#ffffff', fontSize: '0.72rem', fontWeight: 800, padding: '2px 7px', borderRadius: '4px' }}>
                        च.नं. {c.chalaniNo || c.circularNo}
                      </span>
                      <span
                        style={{
                          backgroundColor: c.priority === 'urgent' ? '#fee2e2' : '#e0f2fe',
                          color: c.priority === 'urgent' ? '#dc2626' : '#0369a1',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: '4px',
                        }}
                      >
                        {CIRCULAR_TYPE_LABELS[c.circularType] || c.circularType}
                      </span>
                      {c.replyRequired && (
                        <span style={{ backgroundColor: '#fef3c7', color: '#b45309', fontSize: '0.72rem', fontWeight: 700, padding: '2px 7px', borderRadius: '4px' }}>
                          जवाफ अनिवार्य {c.replyDeadlineBs ? `(म्याद: ${c.replyDeadlineBs})` : ''}
                        </span>
                      )}
                      {isUnread && (
                        <span style={{ backgroundColor: '#dc2626', color: '#ffffff', fontSize: '0.7rem', fontWeight: 800, padding: '2px 7px', borderRadius: '999px' }}>
                          नयाँ (Unread)
                        </span>
                      )}
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '0.96rem', color: '#0f172a' }}>{c.subject}</div>
                    <div style={{ fontSize: '0.77rem', color: '#64748b', marginTop: '0.2rem' }}>
                      प्रेषक: <strong>{c.senderBranch}</strong> ({c.issuedByName}) • मिति: {c.issuedDateBs}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                    {activeTab === 'dispatch' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setComplianceCircularId(c.id)}
                          style={{
                            backgroundColor: '#f0fdf4',
                            border: '1px solid #86efac',
                            color: '#166534',
                            borderRadius: '7px',
                            padding: '0.4rem 0.75rem',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          पठन {toNepaliDigits(c.stats?.readCount || 0)}/{toNepaliDigits(c.stats?.totalTargeted || 0)} ({toNepaliDigits(pct)}%) • जवाफ {toNepaliDigits(c.stats?.repliedCount || 0)}
                        </button>
                        {(c.stats?.pendingCount || 0) > 0 && (
                          <button
                            type="button"
                            onClick={() => remindSmsMut.mutate(c.id)}
                            disabled={remindSmsMut.isPending}
                            title="नपढेका निकायहरूमा तुरुन्त SMS रिमाइन्डर पठाउनुहोस्"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              backgroundColor: '#fffbeb',
                              border: '1px solid #fcd34d',
                              color: '#b45309',
                              borderRadius: '7px',
                              padding: '0.4rem 0.7rem',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Smartphone size={13} /> SMS रिमाइन्डर ({toNepaliDigits(c.stats?.pendingCount || 0)})
                          </button>
                        )}
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenCircular(c)}
                      style={{
                        backgroundColor: '#eff6ff',
                        border: '1px solid #93c5fd',
                        color: '#1d4ed8',
                        borderRadius: '7px',
                        padding: '0.4rem 0.75rem',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      <Eye size={14} /> पत्र हेर्नुहोस् / प्रिन्ट
                    </button>

                    {activeTab === 'inbox' && (
                      <>
                        {(!receipt || receipt.deliveryStatus === 'sent' || receipt.deliveryStatus === 'read') && (
                          <button
                            type="button"
                            onClick={() => markReadMut.mutate({ id: c.id, acknowledge: true })}
                            style={{
                              backgroundColor: '#0284c7',
                              border: 'none',
                              color: '#ffffff',
                              borderRadius: '7px',
                              padding: '0.4rem 0.75rem',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                            }}
                          >
                            <CheckCircle2 size={14} /> प्राप्त / पढेँ
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setReplyTarget(c)}
                          style={{
                            backgroundColor: '#059669',
                            border: 'none',
                            color: '#ffffff',
                            borderRadius: '7px',
                            padding: '0.4rem 0.75rem',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                          }}
                        >
                          <MessageSquareReply size={14} /> जवाफ / प्रतिवेदन
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <Pagination
            currentPage={circularPagination.currentPage}
            totalPages={circularPagination.totalPages}
            totalItems={circularPagination.totalItems}
            pageSize={circularPagination.pageSize}
            startIndex={circularPagination.startIndex}
            endIndex={circularPagination.endIndex}
            onPageChange={circularPagination.setCurrentPage}
            onPageSizeChange={circularPagination.setPageSize}
          />
        </div>
      )}

      {/* TAB 3: Upward Letters */}
      {activeTab === 'upward' && (
        <div className="dt-card" style={{ padding: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>वडा कार्यालय तथा स्वास्थ्य चौकीबाट पालिकामा प्राप्त पत्रहरू (स्वचालित दर्तासहित)</h3>
            <button
              type="button"
              onClick={() => setShowUpwardModal(true)}
              style={{ backgroundColor: '#003893', color: '#fff', border: 'none', borderRadius: '7px', padding: '0.45rem 0.85rem', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
            >
              + नयाँ पत्र पठाउनुहोस्
            </button>
          </div>
          {upwardLetters.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>हालसम्म मातहत निकायबाट कुनै पत्र प्राप्त भएको छैन।</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left' }}>
                    <th style={{ padding: '0.6rem' }}>दर्ता नं.</th>
                    <th style={{ padding: '0.6rem' }}>प्रेषक एकाइ</th>
                    <th style={{ padding: '0.6rem' }}>प्रकार / विषय</th>
                    <th style={{ padding: '0.6rem' }}>लक्षित शाखा</th>
                    <th style={{ padding: '0.6rem' }}>मिति</th>
                    <th style={{ padding: '0.6rem' }}>स्थिति</th>
                  </tr>
                </thead>
                <tbody>
                  {upwardLetters.map((l) => (
                    <tr key={l.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '0.6rem', fontWeight: 800, color: '#003893' }}>{l.dartaNo || l.letterNo}</td>
                      <td style={{ padding: '0.6rem', fontWeight: 700 }}>{l.unitName}</td>
                      <td style={{ padding: '0.6rem' }}>
                        <div style={{ fontWeight: 700 }}>{l.subject}</div>
                        <div style={{ fontSize: '0.73rem', color: '#64748b' }}>{l.letterCategory} • पठाउने: {l.sentByName}</div>
                      </td>
                      <td style={{ padding: '0.6rem' }}>{l.targetBranch}</td>
                      <td style={{ padding: '0.6rem' }}>{l.sentDateBs}</td>
                      <td style={{ padding: '0.6rem' }}>
                        <span style={{ backgroundColor: '#d1fae5', color: '#065f46', padding: '2px 8px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>
                          {l.status === 'registered' ? 'दर्ता भइसकेको' : l.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Subordinate Units Directory */}
      {activeTab === 'units' && (
        <div className="dt-card" style={{ padding: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.85rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>पालिका मातहतका वडा कार्यालय, स्वास्थ्य चौकी र विद्यालयहरू</h3>
            <button
              type="button"
              onClick={() => syncUnitsMut.mutate()}
              disabled={syncUnitsMut.isPending}
              style={{ backgroundColor: '#0284c7', color: '#fff', border: 'none', borderRadius: '7px', padding: '0.45rem 0.85rem', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <RefreshCw size={14} className={syncUnitsMut.isPending ? 'animate-spin' : ''} /> वडा / स्वास्थ्य / विद्यालय सिङ्क गर्नुहोस्
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem' }}>
            {units.map((u) => {
              const meta = UNIT_TYPE_LABELS[u.unitType] || { label: u.unitType, color: '#475569', bg: '#f1f5f9' };
              return (
                <div key={u.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.8rem', backgroundColor: '#ffffff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <span style={{ backgroundColor: meta.bg, color: meta.color, padding: '2px 7px', borderRadius: '6px', fontSize: '0.71rem', fontWeight: 800 }}>
                      {meta.label}
                    </span>
                    <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>{u.unitCode}</span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>{u.nameNp}</div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.25rem' }}>
                    प्रमुख/सम्पर्क: {u.headName || '—'} {u.phone ? `• ${u.phone}` : ''}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* COMPOSE CIRCULAR MODAL */}
      {showComposeModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', width: '100%', maxWidth: '720px', maxHeight: '92vh', overflowY: 'auto', padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.6rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#003893' }}>नयाँ परिपत्र / SMS सूचना पठाउनुहोस्</h3>
              <button type="button" onClick={() => setShowComposeModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            {/* Delivery Mode Selector: Circular Only | SMS Only | Both */}
            <div style={{ marginBottom: '0.9rem' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', display: 'block', marginBottom: '6px' }}>
                सम्प्रेषण माध्यम छान्नुहोस् (परिपत्र / SMS / दुवै):
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                {[
                  { id: 'circular_only', title: 'परिपत्र मात्र', desc: 'चलानी + पोर्टल इनबक्स', icon: <FileText size={16} /> },
                  { id: 'sms_only', title: 'SMS मात्र', desc: 'मोबाइलमा तुरुन्त सूचना', icon: <Smartphone size={16} /> },
                  { id: 'both', title: 'परिपत्र + SMS दुवै', desc: 'पोर्टल र मोबाइल अलर्ट', icon: <Sparkles size={16} /> },
                ].map((m) => {
                  const active = formDeliveryMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setFormDeliveryMode(m.id as any)}
                      style={{
                        textAlign: 'left',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '10px',
                        border: active ? '2px solid #003893' : '1px solid #cbd5e1',
                        backgroundColor: active ? '#eff6ff' : '#f8fafc',
                        color: active ? '#003893' : '#334155',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px',
                      }}
                    >
                      <div style={{ marginTop: '2px' }}>{m.icon}</div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.82rem' }}>{m.title}</div>
                        <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{m.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 1-Click Quick Templates */}
            {formDeliveryMode !== 'sms_only' && (
              <div style={{ marginBottom: '0.85rem', padding: '0.55rem 0.7rem', background: '#f8fafc', borderRadius: '8px', border: '1px dashed #cbd5e1' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569', marginBottom: '5px' }}>
                  ⚡ १-क्लिक तयार नमुना (Quick Templates):
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {[
                    {
                      label: 'मासिक प्रगति माग',
                      subject: 'मासिक/चौमासिक प्रगति विवरण उपलब्ध गराउने सम्बन्धमा।',
                      body: 'प्रस्तुत विषयमा चालु आर्थिक वर्षको यस अवधिसम्मको भौतिक तथा वित्तीय प्रगति विवरण ३ दिनभित्र यस कार्यालयमा पठाउनुहुन अनुरोध छ।',
                      type: 'report_request' as const,
                    },
                    {
                      label: 'समन्वय बैठक सूचना',
                      subject: 'अन्तर-निकाय समन्वय बैठकमा उपस्थित हुने सम्बन्धमा।',
                      body: 'प्रस्तुत विषयमा पालिकाको मासिक समीक्षा तथा समन्वय बैठक तोकिएको मिति र समयमा गाउँपालिकाको सभाहलमा बस्ने हुँदा अनिवार्य उपस्थितिको लागि अनुरोध छ।',
                      type: 'notice' as const,
                    },
                    {
                      label: 'आकस्मिक विपद् सतर्कता',
                      subject: 'आकस्मिक विपद् पूर्वतयारी तथा सतर्कता अपनाउने सम्बन्धमा।',
                      body: 'प्रस्तुत विषयमा मौसमी प्रतिकूलता र सम्भावित विपद्लाई मध्यनजर गर्दै सम्पूर्ण वडा कार्यालय, स्वास्थ्य चौकी र विद्यालयहरूमा उच्च सतर्कता अपनाउन निर्देशन गरिन्छ।',
                      type: 'urgent_directive' as const,
                    },
                  ].map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => {
                        setFormSubject(tpl.subject);
                        setFormBody(tpl.body);
                        setFormType(tpl.type);
                        if (tpl.type === 'urgent_directive') setFormPriority('urgent');
                      }}
                      style={{
                        padding: '3px 9px',
                        borderRadius: '999px',
                        border: '1px solid #bfdbfe',
                        background: '#ffffff',
                        color: '#1e40af',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      + {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>प्रकार</label>
                <select value={formType} onChange={(e) => setFormType(e.target.value as any)} style={{ width: '100%', padding: '0.45rem', borderRadius: '7px', border: '1px solid #cbd5e1', marginTop: '4px' }}>
                  <option value="circular">आधिकारिक परिपत्र (Circular)</option>
                  <option value="urgent_directive">अति जरुरी निर्देशन (SMS अलर्ट सहित)</option>
                  <option value="notice">जानकारी / सूचना</option>
                  <option value="report_request">मासिक / चौमासिक प्रतिवेदन माग</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>प्राथमिकता</label>
                <select value={formPriority} onChange={(e) => setFormPriority(e.target.value as any)} style={{ width: '100%', padding: '0.45rem', borderRadius: '7px', border: '1px solid #cbd5e1', marginTop: '4px' }}>
                  <option value="normal">साधारण</option>
                  <option value="urgent">अति जरुरी (तत्काल अलर्ट)</option>
                  <option value="confidential">गोप्य</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>जारी गर्ने आधिकारिक शाखा</label>
                <select value={formBranch} onChange={(e) => setFormBranch(e.target.value)} style={{ width: '100%', padding: '0.45rem', borderRadius: '7px', border: '1px solid #cbd5e1', marginTop: '4px', backgroundColor: '#ffffff' }}>
                  {withCurrentOption(formBranch).map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>जारी मिति (वि.सं.)</label>
                <NepaliDatePicker value={formIssuedBs} onChange={setFormIssuedBs} />
              </div>
            </div>

            <div style={{ marginTop: '0.75rem' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '4px' }}>लक्षित प्राप्तकर्ता एकाइ वा व्यक्तिगत कर्मचारी छान्नुहोस्</label>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                {[
                  { id: 'all_wards', label: 'सबै वडा कार्यालय' },
                  { id: 'all_health_posts', label: 'सबै स्वास्थ्य चौकी' },
                  { id: 'all_schools', label: 'सबै विद्यालय' },
                  { id: 'all_units', label: 'सबै एकाइ (एकमुष्ट)' },
                  { id: 'custom', label: 'छनोट गरिएका एकाइ' },
                  { id: 'individual', label: 'व्यक्तिगत कर्मचारी / पदाधिकारी' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormAudience(opt.id as any)}
                    style={{
                      padding: '0.38rem 0.75rem',
                      borderRadius: '999px',
                      border: formAudience === opt.id ? '1.5px solid #003893' : '1px solid #cbd5e1',
                      backgroundColor: formAudience === opt.id ? '#e0f2fe' : '#f8fafc',
                      color: formAudience === opt.id ? '#003893' : '#334155',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {formAudience === 'custom' && (
                <div style={{ marginTop: '0.5rem', maxHeight: '140px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.5rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.35rem' }}>
                  {units.map((u) => (
                    <label key={u.id} style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <input
                        type="checkbox"
                        checked={formCustomUnits.includes(u.id)}
                        onChange={(e) =>
                          setFormCustomUnits((prev) =>
                            e.target.checked ? [...prev, u.id] : prev.filter((x) => x !== u.id)
                          )
                        }
                      />
                      <span>{u.nameNp}</span>
                    </label>
                  ))}
                </div>
              )}

              {(formAudience === 'individual' || formCustomUsers.length > 0) && (
                <div style={{ marginTop: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.6rem', backgroundColor: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.77rem', fontWeight: 800, color: '#003893' }}>
                      व्यक्तिगत कर्मचारी / पदाधिकारी छनोट ({toNepaliDigits(formCustomUsers.length)} छानिएका)
                    </span>
                    <input
                      type="text"
                      value={recipientSearch}
                      onChange={(e) => setRecipientSearch(e.target.value)}
                      placeholder="नाम, पद वा इमेल खोज्नुहोस्..."
                      style={{ padding: '0.28rem 0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.76rem', width: '210px' }}
                    />
                  </div>
                  <div style={{ maxHeight: '145px', overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.35rem' }}>
                    {filteredRecipients.map((r) => (
                      <label key={r.id} style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'flex-start', gap: '0.35rem', padding: '0.25rem 0.35rem', borderRadius: '6px', backgroundColor: formCustomUsers.includes(r.userId) ? '#e0f2fe' : '#ffffff', border: '1px solid #e2e8f0', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={formCustomUsers.includes(r.userId)}
                          onChange={(e) =>
                            setFormCustomUsers((prev) =>
                              e.target.checked ? [...prev, r.userId] : prev.filter((x) => x !== r.userId)
                            )
                          }
                        />
                        <span>
                          <strong>{r.fullName}</strong>
                          <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{r.designation} • {r.department}</div>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div style={{ marginTop: '0.75rem' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>विषय *</label>
              <input
                value={formSubject}
                onChange={(e) => setFormSubject(e.target.value)}
                placeholder="जस्तै: चालु आ.व. को दोस्रो चौमासिक प्रगति प्रतिवेदन र खोप विवरण पठाउने सम्बन्धमा।"
                style={{ width: '100%', padding: '0.5rem', borderRadius: '7px', border: '1px solid #cbd5e1', marginTop: '4px' }}
              />
            </div>

            <div style={{ marginTop: '0.75rem' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>परिपत्रको व्यहोरा</label>
              <textarea
                rows={5}
                value={formBody}
                onChange={(e) => setFormBody(e.target.value)}
                placeholder="प्रस्तुत विषयमा स्थानीय सरकार सञ्चालन ऐन, २०७४ बमोजिम..."
                style={{ width: '100%', padding: '0.5rem', borderRadius: '7px', border: '1px solid #cbd5e1', marginTop: '4px' }}
              />
            </div>

            <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', fontWeight: 700 }}>
                <input type="checkbox" checked={formReplyRequired} onChange={(e) => setFormReplyRequired(e.target.checked)} />
                जवाफ / प्रतिवेदन अनिवार्य
              </label>
              {formReplyRequired && (
                <div style={{ width: '210px' }}>
                  <NepaliDatePicker value={formDeadlineBs} onChange={setFormDeadlineBs} placeholder="अन्तिम म्याद (वि.सं.)" />
                </div>
              )}
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', color: '#0284c7' }}>
                <Upload size={14} /> {isUploadingFile ? 'अपलोड हुँदैछ...' : formAttachment ? 'फाइल संलग्न गरियो ✓' : 'PDF/स्क्यान संलग्न गर्नुहोस्'}
                <input
                  type="file"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f, setFormAttachment);
                  }}
                />
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', color: '#B91C1C' }}>
                <input
                  type="checkbox"
                  checked={formPublishToPortal}
                  onChange={(e) => setFormPublishToPortal(e.target.checked)}
                />
                एकीकृत सार्वजनिक सूचना पोर्टल (/notices) र Scrolling Ticker मा पनि प्रकाशित गर्नुहोस्
              </label>
            </div>

            {(formDeliveryMode === 'sms_only' || formDeliveryMode === 'both') && (
              <div style={{ marginTop: '0.75rem', padding: '0.7rem', borderRadius: '9px', background: '#ecfdf5', border: '1px solid #a7f3d0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#065f46', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Smartphone size={14} /> SMS सन्देश {formDeliveryMode === 'sms_only' ? '*' : '(ऐच्छिक — खाली राखेमा स्वतः बन्छ)'}
                  </label>
                  <span style={{ fontSize: '0.7rem', color: '#047857', fontWeight: 700 }}>
                    {toNepaliDigits(formSmsMessage.length)} अक्षर
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={formSmsMessage}
                  onChange={(e) => setFormSmsMessage(e.target.value)}
                  placeholder="जस्तै: पालिकाबाट जरुरी परिपत्र जारी भएको छ, कृपया आजै पोर्टलमा हेर्नुहोला।"
                  style={{ width: '100%', padding: '0.45rem', borderRadius: '7px', border: '1px solid #6ee7b7', background: '#ffffff', fontSize: '0.84rem' }}
                />
              </div>
            )}

            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" onClick={() => setShowComposeModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700 }}>रद्द गर्नुहोस्</button>
              <button
                type="button"
                disabled={
                  (formDeliveryMode === 'sms_only' ? !formSmsMessage.trim() && !formSubject.trim() : !formSubject.trim()) ||
                  (formAudience === 'individual' && formCustomUsers.length === 0) ||
                  createCircularMut.isPending
                }
                onClick={() =>
                  createCircularMut.mutate({
                    fiscalYear: activeFiscalYear,
                    circularType: formType,
                    priority: formPriority,
                    subject: formSubject,
                    bodyHtml: formBody,
                    targetAudience: formAudience,
                    targetUnitIds: formCustomUnits,
                    targetUserIds: formCustomUsers,
                    senderBranch: formBranch,
                    issuedDateBs: formIssuedBs,
                    replyRequired: formReplyRequired,
                    replyDeadlineBs: formDeadlineBs,
                    attachmentUrl: formAttachment,
                    deliveryMode: formDeliveryMode,
                    smsMessage: formSmsMessage,
                  })
                }
                style={{ padding: '0.5rem 1.15rem', borderRadius: '8px', border: 'none', backgroundColor: formDeliveryMode === 'sms_only' ? '#059669' : '#003893', color: '#ffffff', fontWeight: 800, cursor: 'pointer' }}
              >
                {createCircularMut.isPending
                  ? 'पठाइँदैछ...'
                  : formDeliveryMode === 'sms_only'
                  ? 'SMS मात्र पठाउनुहोस्'
                  : formDeliveryMode === 'both'
                  ? 'परिपत्र जारी + SMS पठाउनुहोस्'
                  : 'स्वचालित चलानीसहित जारी गर्नुहोस्'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL LETTERHEAD PREVIEW / PRINT MODAL */}
      {previewCircular && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.72)', zIndex: 1250, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', width: '100%', maxWidth: '860px', maxHeight: '94vh', overflowY: 'auto', padding: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, color: '#003893' }}>आधिकारिक परिपत्र तथा लेटरहेड प्रिभ्यु</div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => printElement('printable-official-circular', 'A4')}
                  style={{ backgroundColor: '#003893', color: '#fff', border: 'none', borderRadius: '6px', padding: '0.4rem 0.85rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                >
                  <Printer size={15} /> प्रिन्ट / PDF डाउनलोड
                </button>
                <button type="button" onClick={() => setPreviewCircular(null)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '6px', padding: '0.4rem 0.65rem', cursor: 'pointer' }}>
                  <X size={16} />
                </button>
              </div>
            </div>

            <CentralDocumentSheet
              id="printable-official-circular"
              chalaniNo={previewCircular.chalaniNo}
              patraSankhya={previewCircular.fiscalYear}
              dateBs={previewCircular.issuedDateBs}
              branchTitle={previewCircular.senderBranch}
              documentTitle={CIRCULAR_TYPE_LABELS[previewCircular.circularType] || 'आधिकारिक परिपत्र'}
            >
              <div style={{ padding: '0.75rem 0.25rem', fontSize: '0.95rem', lineHeight: 1.75, color: '#0f172a' }}>
                <div style={{ fontWeight: 800, marginBottom: '0.65rem' }}>
                  श्री {previewCircular.targetAudience === 'all_wards'
                    ? 'सबै वडा कार्यालयहरू (वडा अध्यक्ष / वडा सचिवज्यू),'
                    : previewCircular.targetAudience === 'all_health_posts'
                    ? 'सबै स्वास्थ्य चौकी / आधारभूत स्वास्थ्य केन्द्र प्रमुखज्यूहरू,'
                    : previewCircular.targetAudience === 'all_schools'
                    ? 'सबै सामुदायिक विद्यालय प्रधानाध्यापकज्यूहरू,'
                    : previewCircular.targetAudience === 'individual'
                    ? 'सम्बद्ध कर्मचारी / पदाधिकारीज्यूहरू,'
                    : 'सबै मातहतका वडा कार्यालय, स्वास्थ्य चौकी तथा शाखाहरू,'}
                </div>
                <div style={{ textAlign: 'center', fontWeight: 800, fontSize: '1.05rem', textDecoration: 'underline', marginBottom: '0.85rem' }}>
                  विषय: {previewCircular.subject}
                </div>
                <div style={{ whiteSpace: 'pre-line', marginBottom: '1.25rem' }}>
                  {previewCircular.bodyHtml || 'प्रस्तुत विषयमा निर्देशनानुसार आवश्यक कार्यान्वयन गरी प्रगति विवरण पठाउनुहुन अनुरोध छ।'}
                </div>

                {previewCircular.attachmentUrl && (
                  <div style={{ marginBottom: '1rem', fontSize: '0.84rem' }}>
                    <strong>संलग्न कागजात:</strong>{' '}
                    <a href={previewCircular.attachmentUrl} target="_blank" rel="noreferrer">
                      डाउनलोड / हेर्नुहोस्
                    </a>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '2rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {previewQrUrl && <img src={previewQrUrl} alt="QR Verify" style={{ width: '74px', height: '74px' }} />}
                    <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                      <div><strong>QR प्रमाणीकरण कोड</strong></div>
                      <div>{previewCircular.qrToken}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ borderTop: '1px solid #0f172a', paddingTop: '4px', fontWeight: 800, minWidth: '180px' }}>
                      {previewCircular.issuedByName}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>{previewCircular.senderBranch}</div>
                  </div>
                </div>
              </div>
            </CentralDocumentSheet>
          </div>
        </div>
      )}

      {/* COMPLIANCE TRACKER MATRIX MODAL */}
      {complianceCircularId && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', zIndex: 1250, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', width: '100%', maxWidth: '820px', maxHeight: '90vh', overflowY: 'auto', padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: '#003893' }}>परिपत्र अध्ययन तथा कार्यान्वयन अनुगमन (Compliance Matrix)</h3>
              <button type="button" onClick={() => setComplianceCircularId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            {isComplianceLoading || !complianceDetail ? (
              <div style={{ padding: '2rem', textAlign: 'center' }}>विवरण लोड हुँदैछ...</div>
            ) : (
              <>
                <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '0.85rem', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontWeight: 800 }}>{complianceDetail.circular.subject}</div>
                  <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '4px' }}>
                    लक्षित: {toNepaliDigits(complianceDetail.summary.totalTargeted)} • हेरिएको: {toNepaliDigits(complianceDetail.summary.readCount)} • जवाफ प्राप्त: {toNepaliDigits(complianceDetail.summary.repliedCount)} • बाँकी: {toNepaliDigits(complianceDetail.summary.pendingCount)}
                  </div>
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left' }}>
                      <th style={{ padding: '0.55rem' }}>अधीनस्थ एकाइ</th>
                      <th style={{ padding: '0.55rem' }}>प्रकार</th>
                      <th style={{ padding: '0.55rem' }}>स्थिति</th>
                      <th style={{ padding: '0.55rem' }}>पढ्ने कर्मचारी</th>
                      <th style={{ padding: '0.55rem' }}>जवाफ / प्रतिवेदन</th>
                    </tr>
                  </thead>
                  <tbody>
                    {complianceDetail.receipts.map((r) => {
                      const sm = DELIVERY_STATUS_META[r.deliveryStatus] || DELIVERY_STATUS_META.sent;
                      return (
                        <tr key={r.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '0.55rem', fontWeight: 700 }}>{r.unitName}</td>
                          <td style={{ padding: '0.55rem' }}>{UNIT_TYPE_LABELS[r.unitType]?.label || r.unitType}</td>
                          <td style={{ padding: '0.55rem' }}>
                            <span style={{ backgroundColor: sm.bg, color: sm.color, padding: '2px 7px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>{sm.label}</span>
                          </td>
                          <td style={{ padding: '0.55rem' }}>{r.readByName || '—'}</td>
                          <td style={{ padding: '0.55rem' }}>
                            {r.replyText || '—'}
                            {r.replyAttachmentUrl && (
                              <div><a href={r.replyAttachmentUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.74rem', color: '#0284c7' }}>संलग्न फाइल</a></div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </>
            )}
          </div>
        </div>
      )}

      {/* UNIT REPLY MODAL */}
      {replyTarget && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', zIndex: 1250, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', width: '100%', maxWidth: '540px', padding: '1.25rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontWeight: 800 }}>परिपत्रको जवाफ / कार्यान्वयन प्रतिवेदन पेश गर्नुहोस्</h3>
            <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '0.75rem' }}>विषय: <strong>{replyTarget.subject}</strong></div>
            <input
              value={replyChalaniNo}
              onChange={(e) => setReplyChalaniNo(e.target.value)}
              placeholder="वडा / स्वास्थ्य चौकी चलानी नं. (ऐच्छिक)"
              style={{ width: '100%', padding: '0.45rem', borderRadius: '7px', border: '1px solid #cbd5e1', marginBottom: '0.6rem' }}
            />
            <textarea
              rows={4}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="कार्यान्वयन विवरण वा प्रतिवेदन सारांश लेख्नुहोस्..."
              style={{ width: '100%', padding: '0.45rem', borderRadius: '7px', border: '1px solid #cbd5e1', marginBottom: '0.6rem' }}
            />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 700, color: '#0284c7', cursor: 'pointer' }}>
              <Upload size={14} /> {replyAttachment ? 'फाइल संलग्न भयो ✓' : 'प्रतिवेदन PDF/फोटो संलग्न गर्नुहोस्'}
              <input type="file" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f, setReplyAttachment); }} />
            </label>
            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={() => setReplyTarget(null)} style={{ padding: '0.45rem 0.9rem', borderRadius: '7px', border: '1px solid #cbd5e1', background: '#fff' }}>रद्द</button>
              <button
                type="button"
                disabled={!replyText.trim() || replyMut.isPending}
                onClick={() => replyMut.mutate({ id: replyTarget.id, replyText, replyChalaniNo, replyAttachmentUrl: replyAttachment })}
                style={{ padding: '0.45rem 1rem', borderRadius: '7px', border: 'none', backgroundColor: '#059669', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                {replyMut.isPending ? 'पठाइँदैछ...' : 'जवाफ पठाउनुहोस्'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UPWARD LETTER MODAL (WARD / HEALTH POST -> PALIKA) */}
      {showUpwardModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', zIndex: 1250, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', width: '100%', maxWidth: '580px', padding: '1.25rem' }}>
            <h3 style={{ margin: '0 0 0.85rem', fontWeight: 800, color: '#003893' }}>वडा / स्वास्थ्य चौकीबाट पालिका केन्द्रमा पत्र पठाउनुहोस्</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginBottom: '0.65rem' }}>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700 }}>प्रेषक एकाइ</label>
                <select value={upUnitId} onChange={(e) => setUpUnitId(e.target.value)} style={{ width: '100%', padding: '0.45rem', borderRadius: '7px', border: '1px solid #cbd5e1', marginTop: '3px' }}>
                  {units.map((u) => <option key={u.id} value={u.id}>{u.nameNp}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700 }}>पत्रको किसिम</label>
                <select value={upCategory} onChange={(e) => setUpCategory(e.target.value)} style={{ width: '100%', padding: '0.45rem', borderRadius: '7px', border: '1px solid #cbd5e1', marginTop: '3px' }}>
                  <option value="मासिक प्रतिवेदन">मासिक / खोप प्रतिवेदन (HMIS/IEMIS)</option>
                  <option value="औषधि तथा सामग्री माग">औषधि तथा जिन्सी सामग्री माग</option>
                  <option value="योजना / सिफारिस">योजना तथा प्रशासनिक सिफारिस</option>
                  <option value="अन्य आधिकारिक पत्र">अन्य आधिकारिक चिठ्ठीपत्र</option>
                </select>
              </div>
            </div>
            <div style={{ marginBottom: '0.6rem' }}>
              <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '3px' }}>प्राप्त गर्ने आधिकारिक पालिका शाखा</label>
              <select value={upBranch} onChange={(e) => setUpBranch(e.target.value)} style={{ width: '100%', padding: '0.45rem', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff' }}>
                {withCurrentOption(upBranch).map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <input value={upSubject} onChange={(e) => setUpSubject(e.target.value)} placeholder="पत्रको विषय *" style={{ width: '100%', padding: '0.45rem', borderRadius: '7px', border: '1px solid #cbd5e1', marginBottom: '0.6rem' }} />
            <textarea rows={4} value={upBody} onChange={(e) => setUpBody(e.target.value)} placeholder="पत्रको विवरण..." style={{ width: '100%', padding: '0.45rem', borderRadius: '7px', border: '1px solid #cbd5e1', marginBottom: '0.6rem' }} />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 700, color: '#0284c7', cursor: 'pointer' }}>
              <Upload size={14} /> {upAttachment ? 'फाइल संलग्न भयो ✓' : 'संलग्न फाइल अपलोड गर्नुहोस्'}
              <input type="file" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f, setUpAttachment); }} />
            </label>
            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={() => setShowUpwardModal(false)} style={{ padding: '0.45rem 0.9rem', borderRadius: '7px', border: '1px solid #cbd5e1', background: '#fff' }}>रद्द</button>
              <button
                type="button"
                disabled={!upSubject.trim() || upwardMut.isPending}
                onClick={() => upwardMut.mutate({ unitId: upUnitId, targetBranch: upBranch, letterCategory: upCategory, subject: upSubject, bodyHtml: upBody, attachmentUrl: upAttachment, fiscalYear: activeFiscalYear })}
                style={{ padding: '0.45rem 1rem', borderRadius: '7px', border: 'none', backgroundColor: '#003893', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                {upwardMut.isPending ? 'पठाइँदैछ...' : 'स्वचालित दर्तासहित पठाउनुहोस्'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CircularCorrespondencePage;

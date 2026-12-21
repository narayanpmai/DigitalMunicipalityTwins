import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Send,
  Search,
  Building2,
  HeartPulse,
  GraduationCap,
  Users,
  Smartphone,
  AlertTriangle,
  Paperclip,
  FileText,
  CheckCheck,
  RefreshCw,
  MessageSquare,
  Phone,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { useAuth } from '../../../context/AuthContext';
import { useFiscalYear } from '../../../context/FiscalYearContext';

interface ChatChannel {
  channelId: string;
  channelType: string;
  nameNp: string;
  unitType: string;
  wardNumber?: number | null;
  headName?: string;
  phone?: string;
  memberCount?: number;
  lastMessage?: string;
  lastSender?: string;
  lastAt?: string | null;
  messageCount?: number;
  unreadCount?: number;
}

interface ChatMessage {
  id: string;
  channelType: string;
  channelId: string;
  channelName: string;
  senderUserId: string;
  senderName: string;
  senderRole: string;
  senderUnitName: string;
  messageText: string;
  attachmentUrl: string;
  attachmentName: string;
  isUrgent: boolean;
  alsoSentSms: boolean;
  smsSentCount: number;
  convertedCircularId: string;
  readCount: number;
  createdAt: string;
}

interface CircularChatBoxProps {
  onPromotedToCircular?: () => void;
}

const getChannelIcon = (unitType: string) => {
  if (unitType === 'health_post') return <HeartPulse size={15} color="#059669" />;
  if (unitType === 'school') return <GraduationCap size={15} color="#7c3aed" />;
  if (unitType === 'broadcast') return <Users size={15} color="#0f4c81" />;
  return <Building2 size={15} color="#0284c7" />;
};

export const CircularChatBox: React.FC<CircularChatBoxProps> = ({ onPromotedToCircular }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { activeFiscalYear } = useFiscalYear();

  const [selectedChannel, setSelectedChannel] = useState<ChatChannel>({
    channelId: 'all_units',
    channelType: 'broadcast_all',
    nameNp: 'सबै सार्वजनिक निकाय',
    unitType: 'broadcast',
  });
  const [channelSearch, setChannelSearch] = useState('');
  const [draftText, setDraftText] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [alsoSendSms, setAlsoSendSms] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: channelsData, isLoading: loadingChannels, refetch: refetchChannels } = useQuery<{
    groups: ChatChannel[];
    units: ChatChannel[];
  }>({
    queryKey: ['circular-chat-channels'],
    queryFn: () => api.get('/circulars/chat/channels'),
    refetchInterval: 15000,
  });

  const { data: messages = [], isLoading: loadingMessages, refetch: refetchMessages } = useQuery<ChatMessage[]>({
    queryKey: ['circular-chat-messages', selectedChannel.channelId],
    queryFn: () =>
      api.get('/circulars/chat/messages', {
        params: { channelId: selectedChannel.channelId },
      }),
    refetchInterval: 8000,
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedChannel.channelId]);

  const sendMutation = useMutation({
    mutationFn: (payload: any) => api.post<ChatMessage>('/circulars/chat/messages', payload),
    onSuccess: (created) => {
      setDraftText('');
      setIsUrgent(false);
      setAlsoSendSms(false);
      setAttachmentUrl('');
      setAttachmentName('');
      queryClient.invalidateQueries({ queryKey: ['circular-chat-messages', selectedChannel.channelId] });
      queryClient.invalidateQueries({ queryKey: ['circular-chat-channels'] });
      if (created?.alsoSentSms) {
        toast.success(`सन्देश पठाइयो (${created.smsSentCount || 0} मोबाइलमा SMS सहित)`);
      }
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'सन्देश पठाउन समस्या आयो।');
    },
  });

  const promoteMutation = useMutation({
    mutationFn: (msgId: string) =>
      api.post(`/circulars/chat/messages/${msgId}/promote-to-circular`, {
        fiscalYear: activeFiscalYear || '२०८३/०८४',
      }),
    onSuccess: () => {
      toast.success('यो सन्देशलाई चलानी नं. सहित आधिकारिक परिपत्र बनाइयो!');
      queryClient.invalidateQueries({ queryKey: ['circular-chat-messages', selectedChannel.channelId] });
      queryClient.invalidateQueries({ queryKey: ['circulars-list'] });
      onPromotedToCircular?.();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'परिपत्र बनाउन समस्या आयो।');
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res: any = await api.post('/circulars/upload', formData);
      setAttachmentUrl(res?.url || '');
      setAttachmentName(file.name);
      toast.success('फाइल संलग्न गरियो।');
    } catch {
      toast.error('फाइल अपलोड असफल भयो।');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftText.trim()) return;
    sendMutation.mutate({
      channelId: selectedChannel.channelId,
      channelType: selectedChannel.channelType,
      channelName: selectedChannel.nameNp,
      messageText: draftText.trim(),
      isUrgent,
      alsoSendSms,
      attachmentUrl,
      attachmentName,
    });
  };

  const filteredGroups = useMemo(() => {
    const q = channelSearch.trim().toLowerCase();
    const list = channelsData?.groups || [];
    if (!q) return list;
    return list.filter((g) => g.nameNp.toLowerCase().includes(q));
  }, [channelsData?.groups, channelSearch]);

  const filteredUnits = useMemo(() => {
    const q = channelSearch.trim().toLowerCase();
    const list = channelsData?.units || [];
    if (!q) return list;
    return list.filter(
      (u) =>
        u.nameNp.toLowerCase().includes(q) ||
        (u.headName || '').toLowerCase().includes(q) ||
        (u.phone || '').includes(q),
    );
  }, [channelsData?.units, channelSearch]);

  const currentUid = String(user?.id || '');

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(260px, 320px) minmax(0, 1fr)',
        background: '#ffffff',
        borderRadius: '14px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 18px rgba(15, 23, 42, 0.05)',
        overflow: 'hidden',
        minHeight: '580px',
        maxHeight: '72vh',
      }}
    >
      {/* LEFT PANE: CHANNELS & PUBLIC UNITS */}
      <div
        style={{
          borderRight: '1px solid #e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          background: '#f8fafc',
          minHeight: 0,
        }}
      >
        <div style={{ padding: '0.85rem', borderBottom: '1px solid #e2e8f0', background: '#ffffff' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MessageSquare size={16} color="#0f4c81" /> सार्वजनिक निकाय च्याट
            </strong>
            <button
              type="button"
              onClick={() => {
                refetchChannels();
                refetchMessages();
              }}
              title="रिफ्रेस"
              style={{ border: 'none', background: 'transparent', color: '#64748b', cursor: 'pointer', padding: '2px' }}
            >
              <RefreshCw size={14} />
            </button>
          </div>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              value={channelSearch}
              onChange={(e) => setChannelSearch(e.target.value)}
              placeholder="वडा, स्वास्थ्य चौकी, विद्यालय खोज्नुहोस्..."
              style={{
                width: '100%',
                padding: '6px 10px 6px 30px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.78rem',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>

        <div style={{ overflowY: 'auto', flex: 1, padding: '0.5rem' }}>
          {loadingChannels ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.8rem', color: '#64748b' }}>निकाय लोड हुँदैछ...</div>
          ) : (
            <>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748b', padding: '0.35rem 0.5rem', textTransform: 'uppercase' }}>
                सामूहिक च्यानल (Broadcast Groups)
              </div>
              {filteredGroups.map((g) => {
                const active = selectedChannel.channelId === g.channelId;
                return (
                  <button
                    key={g.channelId}
                    type="button"
                    onClick={() => setSelectedChannel(g)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '8px',
                      padding: '0.6rem 0.65rem',
                      borderRadius: '10px',
                      border: active ? '1px solid #93c5fd' : '1px solid transparent',
                      background: active ? '#eff6ff' : 'transparent',
                      cursor: 'pointer',
                      marginBottom: '2px',
                    }}
                  >
                    <div style={{ marginTop: '2px' }}>{getChannelIcon(g.unitType)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '0.81rem', fontWeight: active ? 800 : 700, color: active ? '#0f4c81' : '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          # {g.nameNp}
                        </span>
                        {(g.unreadCount || 0) > 0 && (
                          <span style={{ background: '#dc2626', color: '#fff', fontSize: '0.66rem', fontWeight: 800, padding: '1px 6px', borderRadius: '999px' }}>
                            {g.unreadCount}
                          </span>
                        )}
                      </div>
                      {g.lastMessage && (
                        <div style={{ fontSize: '0.71rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                          {g.lastSender}: {g.lastMessage}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}

              <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748b', padding: '0.6rem 0.5rem 0.35rem', textTransform: 'uppercase' }}>
                प्रत्यक्ष निकाय च्याट ({filteredUnits.length})
              </div>
              {filteredUnits.map((u) => {
                const active = selectedChannel.channelId === u.channelId;
                return (
                  <button
                    key={u.channelId}
                    type="button"
                    onClick={() => setSelectedChannel(u)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '8px',
                      padding: '0.55rem 0.65rem',
                      borderRadius: '10px',
                      border: active ? '1px solid #93c5fd' : '1px solid transparent',
                      background: active ? '#eff6ff' : 'transparent',
                      cursor: 'pointer',
                      marginBottom: '2px',
                    }}
                  >
                    <div style={{ marginTop: '2px' }}>{getChannelIcon(u.unitType)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: active ? 800 : 600, color: active ? '#0f4c81' : '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {u.nameNp}
                        </span>
                        {(u.unreadCount || 0) > 0 && (
                          <span style={{ background: '#dc2626', color: '#fff', fontSize: '0.66rem', fontWeight: 800, padding: '1px 6px', borderRadius: '999px' }}>
                            {u.unreadCount}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '1px' }}>
                        {u.lastMessage ? `${u.lastSender}: ${u.lastMessage}` : (u.headName || u.phone || 'सन्देश पठाउनुहोस्')}
                      </div>
                    </div>
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>

      {/* RIGHT PANE: LIVE CHAT BOX */}
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, background: '#ffffff' }}>
        {/* Chat Header */}
        <div
          style={{
            padding: '0.85rem 1.15rem',
            borderBottom: '1px solid #e2e8f0',
            background: 'linear-gradient(90deg, #f8fafc 0%, #eff6ff 100%)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {getChannelIcon(selectedChannel.unitType)}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0f172a' }}>{selectedChannel.nameNp}</div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                {selectedChannel.channelType === 'direct_unit' ? (
                  <>
                    <span>{selectedChannel.headName || 'निकाय प्रमुख'}</span>
                    {selectedChannel.phone && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#0369a1', fontWeight: 600 }}>
                        <Phone size={11} /> {selectedChannel.phone}
                      </span>
                    )}
                  </>
                ) : (
                  <span>सामूहिक आधिकारिक सञ्चार च्यानल • सबै सन्देश अभिलेख सुरक्षित रहन्छ</span>
                )}
              </div>
            </div>
          </div>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', background: '#dcfce7', color: '#166534' }}>
            ● रियल-टाइम सिङ्क सक्रिय
          </span>
        </div>

        {/* Messages Feed */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 1.15rem', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {loadingMessages ? (
            <div style={{ textAlign: 'center', color: '#64748b', padding: '2rem', fontSize: '0.85rem' }}>सन्देश लोड हुँदैछ...</div>
          ) : messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#64748b', padding: '3rem 1rem' }}>
              <MessageSquare size={36} color="#cbd5e1" style={{ marginBottom: '0.5rem' }} />
              <div style={{ fontWeight: 700, color: '#334155', fontSize: '0.9rem' }}>यो च्यानलमा अझै कुनै सन्देश छैन</div>
              <div style={{ fontSize: '0.78rem', marginTop: '4px' }}>
                तलबाट सिधै सन्देश, फाइल वा SMS सहितको सूचना पठाउनुहोस्।
              </div>
            </div>
          ) : (
            messages.map((m) => {
              const isMine = currentUid && m.senderUserId === currentUid;
              return (
                <div
                  key={m.id}
                  style={{
                    alignSelf: isMine ? 'flex-end' : 'flex-start',
                    maxWidth: '80%',
                    background: m.isUrgent ? '#fef2f2' : isMine ? '#0f4c81' : '#ffffff',
                    color: m.isUrgent ? '#7f1d1d' : isMine ? '#ffffff' : '#0f172a',
                    border: m.isUrgent ? '1.5px solid #fca5a5' : isMine ? 'none' : '1px solid #e2e8f0',
                    borderRadius: isMine ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                    padding: '0.7rem 0.95rem',
                    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '4px', fontSize: '0.72rem', opacity: 0.9 }}>
                    <strong>{m.senderName}</strong>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      {m.isUrgent && (
                        <span style={{ background: '#dc2626', color: '#fff', padding: '1px 6px', borderRadius: '999px', fontSize: '0.65rem', fontWeight: 800 }}>
                          अति जरुरी
                        </span>
                      )}
                      {m.alsoSentSms && (
                        <span style={{ background: isMine ? 'rgba(255,255,255,0.2)' : '#dcfce7', color: isMine ? '#fff' : '#166534', padding: '1px 6px', borderRadius: '999px', fontSize: '0.65rem', fontWeight: 700 }}>
                          SMS ({m.smsSentCount})
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.86rem', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{m.messageText}</div>
                  {m.attachmentUrl && (
                    <a
                      href={m.attachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        marginTop: '6px',
                        fontSize: '0.75rem',
                        color: isMine && !m.isUrgent ? '#bfdbfe' : '#0284c7',
                        fontWeight: 700,
                        textDecoration: 'underline',
                      }}
                    >
                      <Paperclip size={12} /> {m.attachmentName || 'संलग्न फाइल हेर्नुहोस्'}
                    </a>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginTop: '6px', paddingTop: '5px', borderTop: isMine && !m.isUrgent ? '1px solid rgba(255,255,255,0.16)' : '1px solid #f1f5f9', fontSize: '0.68rem' }}>
                    <span style={{ opacity: 0.78, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <CheckCheck size={12} /> {m.readCount} ले पढे • {m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                    {m.convertedCircularId ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: 700, color: isMine && !m.isUrgent ? '#a7f3d0' : '#059669' }}>
                        <CheckCircle2 size={11} /> परिपत्र जारी भइसक्यो
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => promoteMutation.mutate(m.id)}
                        disabled={promoteMutation.isPending}
                        title="यो सन्देशलाई चलानी नं. सहित आधिकारिक परिपत्र बनाउनुहोस्"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          padding: '2px 7px',
                          borderRadius: '6px',
                          border: isMine && !m.isUrgent ? '1px solid rgba(255,255,255,0.35)' : '1px solid #cbd5e1',
                          background: isMine && !m.isUrgent ? 'rgba(255,255,255,0.14)' : '#f8fafc',
                          color: isMine && !m.isUrgent ? '#ffffff' : '#0f4c81',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <FileText size={11} /> परिपत्र बनाउनुहोस्
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer Bar */}
        <form onSubmit={handleSend} style={{ padding: '0.75rem 1rem', borderTop: '1px solid #e2e8f0', background: '#ffffff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setAlsoSendSms((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '3px 9px',
                borderRadius: '999px',
                border: alsoSendSms ? '1px solid #059669' : '1px solid #cbd5e1',
                background: alsoSendSms ? '#ecfdf5' : '#f8fafc',
                color: alsoSendSms ? '#047857' : '#475569',
                fontSize: '0.73rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Smartphone size={12} /> {alsoSendSms ? 'SMS सहित पठाइनेछ ✓' : 'SMS सहित पठाउनुहोस्'}
            </button>
            <button
              type="button"
              onClick={() => setIsUrgent((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '3px 9px',
                borderRadius: '999px',
                border: isUrgent ? '1px solid #dc2626' : '1px solid #cbd5e1',
                background: isUrgent ? '#fef2f2' : '#f8fafc',
                color: isUrgent ? '#b91c1c' : '#475569',
                fontSize: '0.73rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <AlertTriangle size={12} /> {isUrgent ? 'अति जरुरी चिन्हित ✓' : 'अति जरुरी'}
            </button>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '3px 9px',
                borderRadius: '999px',
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#475569',
                fontSize: '0.73rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Paperclip size={12} /> {uploadingFile ? 'अपलोड...' : attachmentName || 'फाइल संलग्न'}
              <input type="file" onChange={handleFileUpload} style={{ display: 'none' }} />
            </label>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder={`${selectedChannel.nameNp} मा सन्देश लेख्नुहोस्...`}
              style={{
                flex: 1,
                padding: '0.6rem 0.85rem',
                borderRadius: '10px',
                border: '1.5px solid #cbd5e1',
                fontSize: '0.86rem',
                outline: 'none',
              }}
            />
            <button
              type="submit"
              disabled={sendMutation.isPending || !draftText.trim()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0.6rem 1.15rem',
                borderRadius: '10px',
                border: 'none',
                background: '#0f4c81',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: draftText.trim() ? 'pointer' : 'not-allowed',
                opacity: draftText.trim() ? 1 : 0.65,
              }}
            >
              <Send size={15} /> पठाउनुहोस्
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

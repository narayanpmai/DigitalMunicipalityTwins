import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { aiApi, type AiChatMessage } from '../../api/ai';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { api, getTenantId } from '../../api/client';
import { toNepaliDigits } from '../../utils/nepaliCalendar';
import { renderFormattedChatText, stripChatMarkdown } from '../../utils/chatFormat';
import {
  Bot,
  User,
  Send,
  MessageSquare,
  Trash2,
  ExternalLink,
  BookOpen,
  Volume2,
  Download,
  CheckCircle2,
  Copy,
  Check,
  Database,
  Building2,
  Users,
  Wallet,
  Ambulance,
  FileCheck2,
  Mountain,
  Stethoscope,
  ThumbsUp,
  ThumbsDown,
  Mic,
  MicOff,
} from 'lucide-react';

export const AiAssistantPage: React.FC = () => {
  const navigate = useNavigate();
  const { settings, tenantId } = useTenant();
  const { activeFiscalYear } = useFiscalYear();
  const effTenant = (tenantId || getTenantId() || '').toLowerCase();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: liveCtx, isLoading: loadingLiveCtx } = useQuery({
    queryKey: ['ai-assistant-live-context', effTenant, activeFiscalYear],
    queryFn: async () => {
      try {
        const res: any = await api.get('/ai-assistant/live-context', {
          params: activeFiscalYear ? { fiscalYear: activeFiscalYear } : undefined,
        });
        return res?.data || res || null;
      } catch {
        return null;
      }
    },
    staleTime: 2 * 60 * 1000,
  });

  const palikaName = liveCtx?.palikaName || settings?.palika_name || 'स्थानीय तह कार्यालय';
  const totalWards = Number(liveCtx?.totalWards || settings?.total_wards || 0);
  const displayFy = liveCtx?.activeFiscalYear || activeFiscalYear || '-';

  const totalPopulation = Number(liveCtx?.totalPopulation || 0);
  const totalHouseholds = Number(liveCtx?.totalHouseholds || 0);
  const gpsHouseholds = Number(liveCtx?.verifiedGpsHouseholds || 0);
  const totalProjects = Number(liveCtx?.totalProjects || 0);
  const allocatedBudgetNpr = Number(liveCtx?.totalAllocatedBudget || 0);
  const budgetText =
    allocatedBudgetNpr > 0
      ? `रु. ${toNepaliDigits((allocatedBudgetNpr / 1e7).toFixed(2))} करोड`
      : liveCtx?.profileAnnualBudget || 'रु. ०.०० करोड';

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const sessionIdRef = useRef<string>(`ai_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    setMessages([
      {
        id: 'welcome',
        sender: 'ai',
        text: `नमस्ते! म **${palikaName}** को डिजिटल ट्विन एआई सहायक (AI Twin Advisor) हुँ।\n\nम तपाईंलाई ${totalWards > 0 ? `पालिकाका **${toNepaliDigits(totalWards)} वटै वडा**, ` : ''}वार्षिक बजेट, विकास योजना, जनप्रतिनिधि तथा प्रमुख प्रशासकीय अधिकृतको सम्पर्क, अस्पताल/एम्बुलेन्स (HIMS), भेटेरिनरी सेवा, नागरिक ई-सेवा र पर्यटन सम्बन्धी **प्रत्यक्ष PostgreSQL डाटाबेस (SSoT)** मा आधारित यथार्थ जानकारी दिन तयार छु।`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        source: `${palikaName} एकीकृत डिजिटल ट्विन डाटाबेस (SSoT)`,
        confidence: 'high',
        suggestedActions: [
          'नागरिक बडापत्र हेर्नुहोस्',
          'आकस्मिक एम्बुलेन्स तथा अस्पताल सेवा',
          'जनप्रतिनिधि तथा पदाधिकारी सम्पर्क',
          'भेटेरिनरी अस्पताल तथा पशु सेवा',
        ],
        navigationUrl: '/badapatra',
      },
    ]);
  }, [palikaName, totalWards]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const quickPrompts = [
    {
      title: 'वडागत विवरण र जनसंख्या',
      icon: Building2,
      color: '#1d4ed8',
      bg: '#eff6ff',
      prompt: `${palikaName}का सबै वडाको विवरण र जनसंख्या दिनुहोस्`,
    },
    {
      title: 'जनप्रतिनिधि र प्रमुख प्रशासकीय अधिकृत',
      icon: Users,
      color: '#0f766e',
      bg: '#f0fdfa',
      prompt: `${palikaName}का अध्यक्ष, उपाध्यक्ष, प्रमुख प्रशासकीय अधिकृत र वडा अध्यक्षको सम्पर्क विवरण दिनुहोस्`,
    },
    {
      title: 'बजेट र विकास योजना स्थिति',
      icon: Wallet,
      color: '#7c3aed',
      bg: '#f5f3ff',
      prompt: `चालु आर्थिक वर्षको बजेट र विकास योजनाहरू कति छन्?`,
    },
    {
      title: 'नागरिकता र ई-सिफारिस प्रक्रिया',
      icon: FileCheck2,
      color: '#0369a1',
      bg: '#f0f9ff',
      prompt: `नागरिकता सिफारिसका लागि के के कागजात चाहिन्छ?`,
    },
    {
      title: 'अस्पताल र आकस्मिक एम्बुलेन्स',
      icon: Ambulance,
      color: '#dc2626',
      bg: '#fef2f2',
      prompt: `आकस्मिक एम्बुलेन्स र स्वास्थ्य सेवा कहाँ उपलब्ध छ?`,
    },
    {
      title: 'भेटेरिनरी र पर्यटन विवरण',
      icon: Mountain,
      color: '#059669',
      bg: '#ecfdf5',
      prompt: `${palikaName}का पर्यटकीय गन्तव्य र भेटेरिनरी सेवा विवरण दिनुहोस्`,
    },
  ];

  const handleSpeak = async (text: string) => {
    const clean = stripChatMarkdown(text);
    if (!clean) return;
    await aiApi.speakNepali(clean);
  };

  const handleToggleVoiceInput = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      toast.error('तपाईंको ब्राउजरमा नेपाली भ्वाइस टाइप (Speech-to-Text) उपलब्ध छैन।');
      return;
    }
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = 'ne-NP';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInputQuery((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
      toast.error('आवाज पहिचान गर्न सकिएन। कृपया माइक्रोफोन जाँच गर्नुहोस्।');
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleFeedback = async (msg: AiChatMessage, rating: 'Positive' | 'Negative') => {
    if (!msg.logId) return;
    try {
      await aiApi.sendFeedback(msg.logId, rating);
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, feedback: rating } : m))
      );
      toast.success(rating === 'Positive' ? 'तपाईंको सकारात्मक प्रतिक्रिया सुरक्षित गरियो!' : 'प्रतिक्रिया सुरक्षित गरियो। हामी उत्तर अझ सुधार्नेछौं।');
    } catch {
      toast.error('प्रतिक्रिया सुरक्षित गर्न सकिएन।');
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(stripChatMarkdown(text));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleExportChat = () => {
    const chatContent = messages
      .map(
        (m) =>
          `[${m.timestamp}] ${m.sender === 'user' ? 'नागरिक / प्रयोगकर्ता' : 'एआई डिजिटल सहायक'}:\n${stripChatMarkdown(m.text)}\n${
            m.source ? `स्रोत: ${m.source}\n` : ''
          }`
      )
      .join('\n---\n\n');

    const blob = new Blob([chatContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${effTenant || 'municipal'}_ai_chat_${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSend = async (queryToSend?: string) => {
    const query = queryToSend || inputQuery;
    if (!query.trim() || isLoading) return;

    const userMsg: AiChatMessage = {
      id: 'u-' + Date.now(),
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!queryToSend) setInputQuery('');
    setIsLoading(true);

    try {
      const historyPayload = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-6)
        .map((m) => ({
          role: (m.sender === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
          content: m.text,
        }));
      const res = await aiApi.chat(query, 'ne', {
        sessionId: sessionIdRef.current,
        history: historyPayload,
      });
      const aiMsg: AiChatMessage = {
        id: 'ai-' + Date.now(),
        logId: res.logId || null,
        sender: 'ai',
        text: res.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        source: res.source || (res.sources ? res.sources.join(', ') : undefined),
        confidence: res.confidence || 'high',
        suggestedActions: res.suggestedActions,
        navigationUrl: res.navigationUrl,
        mode: res.mode,
        feedback: null,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: 'err-' + Date.now(),
          sender: 'ai',
          text: 'माफ गर्नुहोस्, हाल सर्भरसँग सम्पर्क हुन सकेन। कृपया केही समयपछि पुन: प्रयास गर्नुहोस्।',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          source: 'प्रणाली त्रुटि',
          confidence: 'low',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '1340px', margin: '0 auto', padding: '1rem 1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* ── GRADIENT HERO HEADER ── */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 52%, #0284c7 100%)',
          borderRadius: '18px',
          padding: '1.15rem 1.4rem',
          color: '#ffffff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          boxShadow: '0 10px 28px rgba(15, 23, 42, 0.14)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              background: 'rgba(255, 255, 255, 0.16)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Bot size={26} color="#bae6fd" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '2px' }}>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  background: 'rgba(16, 185, 129, 0.22)',
                  border: '1px solid rgba(110, 231, 183, 0.45)',
                  color: '#a7f3d0',
                  padding: '2px 9px',
                  borderRadius: '999px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <Database size={11} /> प्रत्यक्ष PostgreSQL डाटाबेस (SSoT) • आ.व. {displayFy}
              </span>
              <span style={{ fontSize: '0.76rem', color: '#bae6fd', fontWeight: 700 }}>{palikaName}</span>
            </div>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 900, margin: 0, color: '#ffffff', letterSpacing: '-0.01em' }}>
              डिजिटल ट्विन एआई सहायक (AI Twin Advisor)
            </h1>
            <p style={{ fontSize: '0.82rem', color: '#dbeafe', margin: '2px 0 0' }}>
              पालिकाको वास्तविक डाटाबेसमा आधारित स्मार्ट जानकारी, सेवा मार्गदर्शन र प्रत्यक्ष विश्लेषण
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleExportChat}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.5rem 0.9rem',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.14)',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              color: '#ffffff',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Download size={15} /> संवाद डाउनलोड
          </button>
          <button
            type="button"
            onClick={() => messages.length > 0 && setMessages([messages[0]])}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.5rem 0.9rem',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.92)',
              border: 'none',
              color: '#0f172a',
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            <Trash2 size={15} /> नयाँ च्याट
          </button>
        </div>
      </div>

      {/* ── MAIN WORKSPACE: LEFT TELEMETRY RAIL + RIGHT CHAT CONSOLE ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', alignItems: 'start' }}>
        {/* LIVE SSoT TELEMETRY SIDEBAR (Strictly DB Values) */}
        <div
          className="dt-card"
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            padding: '1rem 1.1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
            gridColumn: 'span 1',
            maxWidth: '340px',
          }}
        >
          <div style={{ fontWeight: 900, fontSize: '0.9rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.55rem' }}>
            <Database size={16} color="#0284c7" />
            <span>प्रत्यक्ष डाटाबेस स्थिति (Live SSoT)</span>
          </div>

          {loadingLiveCtx ? (
            <div style={{ fontSize: '0.8rem', color: '#64748b', padding: '0.75rem 0' }}>तथ्याङ्क लोड हुँदैछ...</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.6rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700 }}>कुल वडा</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#1d4ed8' }}>{toNepaliDigits(totalWards)} वटा</div>
              </div>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.6rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700 }}>कुल जनसंख्या</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0f766e' }}>{toNepaliDigits(totalPopulation.toLocaleString('en-IN'))}</div>
              </div>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.6rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700 }}>घरधुरी (GPS)</div>
                <div style={{ fontSize: '1rem', fontWeight: 900, color: '#334155' }}>
                  {toNepaliDigits(totalHouseholds.toLocaleString('en-IN'))}
                  <span style={{ fontSize: '0.72rem', color: '#059669', display: 'block' }}>
                    GPS: {toNepaliDigits(gpsHouseholds.toLocaleString('en-IN'))}
                  </span>
                </div>
              </div>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.6rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700 }}>दर्ता योजना</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#7c3aed' }}>{toNepaliDigits(totalProjects)} वटा</div>
              </div>
              <div style={{ gridColumn: 'span 2', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '0.6rem 0.75rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#166534', fontWeight: 700 }}>वार्षिक बजेट (आ.व. {displayFy})</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#15803d' }}>{budgetText}</div>
              </div>
            </div>
          )}

          <div style={{ fontSize: '0.74rem', color: '#475569', background: '#f8fafc', borderRadius: '10px', padding: '0.6rem 0.75rem', border: '1px dashed #cbd5e1', lineHeight: 1.5 }}>
            <div>🏥 स्वास्थ्य संस्था: <strong>{toNepaliDigits(liveCtx?.totalHealthPosts || 0)}</strong> | 🐄 भेटेरिनरी पशु: <strong>{toNepaliDigits(liveCtx?.vetAnimalsCount || 0)}</strong></div>
            <div>👥 जनप्रतिनिधि: <strong>{toNepaliDigits(liveCtx?.totalRepresentatives || 0)}</strong> | कर्मचारी: <strong>{toNepaliDigits(liveCtx?.totalEmployees || 0)}</strong></div>
            <div>📞 कार्यालय/एम्बुलेन्स: <strong>{liveCtx?.ambulancePhone || liveCtx?.officePhone || '-'}</strong></div>
          </div>

          <button
            type="button"
            onClick={() => handleSend(`${palikaName}को भेटेरिनरी अस्पताल र स्वास्थ्य संस्थाको हालको अवस्था दिनुहोस्`)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '0.5rem',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              fontSize: '0.78rem',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            <Stethoscope size={14} color="#059669" /> स्वास्थ्य र भेटेरिनरी स्थिति सोध्नुहोस्
          </button>
        </div>

        {/* RIGHT CONSOLE: 2-ROW QUICK PROMPTS + CHAT LOG + COMPOSER */}
        <div style={{ gridColumn: 'span 3', display: 'flex', flexDirection: 'column', gap: '0.85rem', minWidth: 0 }}>
          {/* 2-Row Quick Prompts Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(225px, 1fr))',
              gap: '0.55rem',
            }}
          >
            {quickPrompts.map((item, idx) => {
              const IconComp = item.icon;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(item.prompt)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    background: '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'left',
                    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)',
                    transition: 'all 0.18s ease',
                  }}
                >
                  <span
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '8px',
                      background: item.bg,
                      color: item.color,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <IconComp size={16} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '3px' }}>
                      <MessageSquare size={10} color={item.color} /> प्रत्यक्ष सोध्नुहोस्
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Chat Container + Sticky Composer */}
          <div
            className="dt-card"
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              display: 'flex',
              flexDirection: 'column',
              height: '520px',
              boxShadow: '0 6px 24px rgba(15, 23, 42, 0.05)',
              overflow: 'hidden',
            }}
          >
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', background: '#f8fafc' }}>
              {messages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    gap: '0.7rem',
                    maxWidth: m.sender === 'user' ? '78%' : '90%',
                    alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  }}
                >
                  {m.sender === 'ai' && (
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '11px',
                        background: 'linear-gradient(135deg, #1e40af, #0284c7)',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        boxShadow: '0 3px 8px rgba(2, 132, 199, 0.25)',
                      }}
                    >
                      <Bot size={19} />
                    </div>
                  )}

                  <div
                    style={{
                      backgroundColor: m.sender === 'user' ? '#1e40af' : '#ffffff',
                      color: m.sender === 'user' ? '#ffffff' : '#0f172a',
                      border: m.sender === 'user' ? 'none' : '1px solid #e2e8f0',
                      padding: '0.95rem 1.15rem',
                      borderRadius: m.sender === 'user' ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                      fontSize: '0.9rem',
                      boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.55rem',
                    }}
                  >
                    {renderFormattedChatText(m.text, m.sender === 'user')}

                    {m.sender === 'ai' && m.source && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '0.5rem',
                          paddingTop: '0.5rem',
                          borderTop: '1px dashed #e2e8f0',
                          fontSize: '0.74rem',
                          color: '#64748b',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <BookOpen size={13} color="#0284c7" />
                          <span>स्रोत: <strong>{m.source}</strong></span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                          <span
                            style={{
                              padding: '2px 7px',
                              borderRadius: '999px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              backgroundColor: m.confidence === 'high' ? '#dcfce7' : '#fef9c3',
                              color: m.confidence === 'high' ? '#15803d' : '#854d0e',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                            }}
                          >
                            <CheckCircle2 size={11} />
                            {m.confidence === 'high' ? 'प्रत्यक्ष प्रमाणित' : 'मध्यम'}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleCopy(m.id, m.text)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569', display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.74rem', fontWeight: 700 }}
                          >
                            {copiedId === m.id ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                            <span>{copiedId === m.id ? 'कपी भयो' : 'कपी'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSpeak(m.text)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#0284c7', display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.74rem', fontWeight: 700 }}
                          >
                            <Volume2 size={14} /> सुन्नुहोस्
                          </button>

                          {m.logId && (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginLeft: '2px' }}>
                              <button
                                type="button"
                                title="सही र उपयोगी उत्तर (👍)"
                                onClick={() => handleFeedback(m, 'Positive')}
                                style={{
                                  background: m.feedback === 'Positive' ? '#dcfce7' : 'none',
                                  border: '1px solid #e2e8f0',
                                  borderRadius: '6px',
                                  padding: '2px 5px',
                                  cursor: 'pointer',
                                  color: m.feedback === 'Positive' ? '#15803d' : '#64748b',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                }}
                              >
                                <ThumbsUp size={12} />
                              </button>
                              <button
                                type="button"
                                title="सुधार आवश्यक (👎)"
                                onClick={() => handleFeedback(m, 'Negative')}
                                style={{
                                  background: m.feedback === 'Negative' ? '#fee2e2' : 'none',
                                  border: '1px solid #e2e8f0',
                                  borderRadius: '6px',
                                  padding: '2px 5px',
                                  cursor: 'pointer',
                                  color: m.feedback === 'Negative' ? '#b91c1c' : '#64748b',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                }}
                              >
                                <ThumbsDown size={12} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {m.sender === 'ai' && (m.suggestedActions || m.navigationUrl) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                        {m.navigationUrl && (
                          <button
                            type="button"
                            onClick={() => navigate(m.navigationUrl!)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '0.32rem 0.65rem',
                              borderRadius: '7px',
                              border: '1px solid #0284c7',
                              backgroundColor: '#eff6ff',
                              color: '#0369a1',
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            <ExternalLink size={12} /> सम्बन्धित पोर्टल खोल्नुहोस्
                          </button>
                        )}
                        {(m.suggestedActions || []).map((action, aIdx) => (
                          <button
                            key={aIdx}
                            type="button"
                            onClick={() => handleSend(action)}
                            style={{
                              padding: '0.28rem 0.6rem',
                              borderRadius: '7px',
                              border: '1px solid #e2e8f0',
                              backgroundColor: '#f8fafc',
                              color: '#334155',
                              fontSize: '0.74rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            💡 {action}
                          </button>
                        ))}
                      </div>
                    )}

                    <div style={{ fontSize: '0.75rem', opacity: 0.65, textAlign: 'right' }}>{m.timestamp}</div>
                  </div>

                  {m.sender === 'user' && (
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '10px',
                        backgroundColor: '#cbd5e1',
                        color: '#1e293b',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <User size={18} />
                    </div>
                  )}
                </div>
              ))}

              {isLoading && (
                <div style={{ display: 'flex', gap: '0.7rem', alignSelf: 'flex-start', alignItems: 'center' }}>
                  <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#dbeafe', color: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Bot size={18} />
                  </div>
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', padding: '0.75rem 1rem', borderRadius: '12px', fontSize: '0.84rem', color: '#475569' }}>
                    प्रत्यक्ष PostgreSQL डाटाबेसबाट जानकारी खोज्दैछ...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Pinned Modern Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              style={{
                display: 'flex',
                gap: '0.65rem',
                padding: '0.75rem 1rem',
                background: '#ffffff',
                borderTop: '1px solid #e2e8f0',
                alignItems: 'center',
              }}
            >
              <input
                type="text"
                style={{
                  flex: 1,
                  padding: '0.72rem 1rem',
                  borderRadius: '12px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.92rem',
                  outline: 'none',
                  background: '#f8fafc',
                }}
                placeholder="तपाईंको प्रश्न यहाँ टाइप गर्नुहोस् (वडा, बजेट, हाकिम, अस्पताल, भेटेरिनरी, सिफारिस)..."
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
              />
              <button
                type="button"
                onClick={handleToggleVoiceInput}
                title={isListening ? 'भ्वाइस रोक्नुहोस्' : 'नेपाली आवाजमा बोल्नुहोस्'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.72rem',
                  borderRadius: '12px',
                  border: isListening ? '1.5px solid #dc2626' : '1.5px solid #cbd5e1',
                  backgroundColor: isListening ? '#fef2f2' : '#f8fafc',
                  color: isListening ? '#dc2626' : '#334155',
                  cursor: 'pointer',
                }}
              >
                {isListening ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
              <button
                type="submit"
                disabled={isLoading || !inputQuery.trim()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.72rem 1.35rem',
                  borderRadius: '12px',
                  border: 'none',
                  background: isLoading || !inputQuery.trim() ? '#94a3b8' : 'linear-gradient(135deg, #1d4ed8, #0284c7)',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  cursor: isLoading || !inputQuery.trim() ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 12px rgba(2, 132, 199, 0.28)',
                }}
              >
                <Send size={16} /> पठाउनुहोस्
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AiAssistantPage;

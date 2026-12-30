import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bot,
  User,
  Send,
  MessageSquare,
  RotateCcw,
  Download,
  Volume2,
  Copy,
  ExternalLink,
  Check,
  History,
  Building2,
  FileText,
  Ambulance,
  TrendingUp,
  Mountain,
  Layers,
  Sprout,
  Users
} from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { api, getAuthToken, getTenantId, isPanchpokhariTenant } from '../../api/client';
import { toNepaliDigits } from '../../utils/nepaliCalendar';
import './AiAssistantPortal.css';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  sources?: string[];
  actions?: string[];
  navigationUrl?: string;
  confidence?: string;
  timestamp?: string;
}

interface PromptLog {
  id: string;
  user_prompt: string;
  ai_response: string;
  timestamp: string;
}

export default function AiAssistantPortal() {
  const navigate = useNavigate();
  const { confirm, confirmModal } = useConfirm();
  const { settings, tenantId } = useTenant();
  const { activeFiscalYear } = useFiscalYear();

  const effTenant = (tenantId || getTenantId() || '').toLowerCase();
  const isPanchpokhari = isPanchpokhariTenant(effTenant);
  const palikaName = settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');

  const { data: liveCtx } = useQuery({
    queryKey: ['ai-portal-live-context', effTenant, activeFiscalYear],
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

  const { data: liveDashStats } = useQuery({
    queryKey: ['ai-portal-live-stats', effTenant, activeFiscalYear],
    queryFn: async () => {
      try {
        const res: any = await api.get('/dashboard/stats', {
          params: activeFiscalYear ? { fiscalYear: activeFiscalYear } : undefined,
        });
        return res?.data || res || null;
      } catch {
        return null;
      }
    },
    staleTime: 2 * 60 * 1000,
  });

  const displayFiscalYear = liveCtx?.activeFiscalYear || liveDashStats?.fiscalYear || activeFiscalYear || '-';
  const totalWards = Number(liveCtx?.totalWards || settings?.total_wards || 0);
  const totalPopRaw = Number(liveCtx?.totalPopulation || liveDashStats?.totalPopulation || 0);
  const totalHhRaw = Number(liveCtx?.totalHouseholds || liveDashStats?.totalHouseholds || 0);
  const gpsHhRaw = Number(liveCtx?.verifiedGpsHouseholds || liveDashStats?.totalGpsHouses || 0);
  const totalProjectsRaw = Number(liveCtx?.totalProjects ?? liveDashStats?.totalProjects ?? 0);

  const totalPopulation = totalPopRaw > 0
    ? toNepaliDigits(totalPopRaw.toLocaleString('en-IN'))
    : '०';
  const totalHouseholds = totalHhRaw > 0
    ? toNepaliDigits(totalHhRaw.toLocaleString('en-IN'))
    : '०';
  const gpsHouseholds = gpsHhRaw > 0
    ? toNepaliDigits(gpsHhRaw.toLocaleString('en-IN'))
    : '०';

  const allocatedBudgetNpr = Number(liveCtx?.totalAllocatedBudget || liveDashStats?.totalAllocatedBudget || 0);
  const fyApprovedNpr = Number(liveCtx?.fyApprovedBudgetNpr || 0);
  const profileBudgetText = String(liveCtx?.profileAnnualBudget || liveDashStats?.profileAnnualBudget || '').trim();
  const annualBudget = allocatedBudgetNpr > 0
    ? `रू. ${toNepaliDigits((allocatedBudgetNpr / 1e7).toFixed(2))} करोड`
    : fyApprovedNpr > 0
      ? `रू. ${toNepaliDigits((fyApprovedNpr / 1e7).toFixed(2))} करोड`
      : (profileBudgetText || 'रू. ०.०० करोड');
  const activeProjects = toNepaliDigits(totalProjectsRaw);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [history, setHistory] = useState<PromptLog[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Set initial welcome message depending on active tenant
  useEffect(() => {
    setMessages([
      {
        id: 'init',
        sender: 'ai',
        text: `नमस्कार! म **${palikaName}** को आधिकारिक **एआई डिजिटल सहायक (AI Copilot)** हुँ। \n\nमलाई पालिकाको वडा विवरण, जनप्रतिनिधि तथा कर्मचारी सम्पर्क, वार्षिक बजेट तथा विकास योजनाहरू, नागरिकता तथा ई-सिफारिस, अनलाइन नक्सापास (e-BPS), २४ घण्टा आकस्मिक स्वास्थ्य सेवा वा नागरिक बडापत्र सम्बन्धी प्रश्न सोध्न सक्नुहुन्छ।`,
        sources: [`${palikaName} डिजिटल ट्विन डाटाबेस`],
        actions: ['नागरिक बडापत्र हेर्नुहोस्', 'डिजिटल प्रोफाइल', 'अनलाइन सिफारिस'],
        navigationUrl: '/badapatra',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  }, [palikaName, effTenant]);

  // Fetch authenticated history from backend using tenant-scoped API client
  const fetchHistory = async () => {
    if (!getAuthToken()) {
      setHistory([]);
      return;
    }
    try {
      const data: any = await api.get('/ai-assistant/logs/');
      setHistory(Array.isArray(data) ? data : (data?.data || []));
    } catch {
      setHistory([]);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [messages.length, effTenant]);

  const quickPrompts = [
    { label: `🏛️ पालिका परिचय र ${toNepaliDigits(totalWards)} वडाहरू`, query: `${palikaName}को परिचय र वडागत विवरण दिनुहोस्` },
    { label: '👥 जनप्रतिनिधि तथा पदाधिकारी सम्पर्क', query: `${palikaName}का प्रमुख, उपप्रमुख, प्रमुख प्रशासकीय अधिकृत र वडा अध्यक्षहरूको सम्पर्क विवरण दिनुहोस्` },
    { label: '📊 जनसांख्यिकी तथा घरधुरी विवरण', query: `${palikaName}को कुल जनसंख्या, घरधुरी र वडागत तथ्याङ्क दिनुहोस्` },
    { label: '📜 नागरिकता सिफारिस प्रक्रिया', query: 'नागरिकता सिफारिसका लागि के के कागजात चाहिन्छ?' },
    { label: '🚑 २४/७ एम्बुलेन्स तथा स्वास्थ्य', query: 'आकस्मिक एम्बुलेन्स सेवा र स्वास्थ्य संस्था कहाँ उपलब्ध छ?' },
    { label: '💰 बजेट र विकास योजनाहरू', query: 'चालु आर्थिक वर्षको बजेट र विकास योजनाहरू कति छन्?' },
    { label: '🏗️ नक्सापास (e-BPS)', query: 'घर निर्माण गर्न अनलाइन नक्सापास (e-BPS) कसरी गर्ने?' },
    { label: '🏔️ पर्यटन तथा होमस्टे', query: `${palikaName}का पर्यटकीय गन्तव्य र होटल होमस्टे विवरण दिनुहोस्` }
  ];

  const sendMessage = async (queryToSend?: string) => {
    const textToSend = queryToSend || inputValue;
    if (!textToSend.trim() || isTyping) return;

    const userMsg: ChatMessage = {
      id: 'u-' + Date.now(),
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!queryToSend) setInputValue('');
    setIsTyping(true);

    try {
      const activeTenant = effTenant || getTenantId() || '';
      const data: any = await api.post('/ai-assistant/chat/', {
        prompt: textToSend,
        tenant_id: activeTenant || undefined,
      });
      const aiMsg: ChatMessage = {
        id: 'ai-' + Date.now(),
        sender: 'ai',
        text: data?.reply || data?.answer,
        sources: data?.sources,
        actions: data?.actions,
        navigationUrl: data?.navigationUrl,
        confidence: data?.confidence || 'high',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id: 'err-' + Date.now(),
          sender: 'ai',
          text: 'माफ गर्नुहोला, सर्भरसँग सम्पर्क हुन सकेन। कृपया केही समयपछि पुनः प्रयास गर्नुहोस्।',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSpeak = (text: string) => {
    if (!('speechSynthesis' in window)) {
      toast.error('तपाईंको ब्राउजरमा बोली आवाज (Text-to-Speech) सुविधा उपलब्ध छैन।');
      return;
    }
    window.speechSynthesis.cancel();
    // Strip markdown formatting for cleaner speech
    const cleanText = text.replace(/[*#•_-]/g, '').trim();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'ne-NP';
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearChat = async () => {
    if (await confirm({ title: 'च्याट सफा गर्ने पुष्टि', message: 'के तपाईं हालको च्याट कुराकानी सफा गर्न चाहनुहुन्छ?', tone: 'warning', confirmText: 'सफा गर्नुहोस्' })) {
      setMessages([
        {
          id: 'init-fresh',
          sender: 'ai',
          text: `नमस्ते! नयाँ च्याट सुरु भएको छ। मलाई ${palikaName} सम्बन्धी कुनै पनि जिज्ञासा सोध्नुहोस्।`,
          sources: [`${palikaName} आधिकारिक डिजिटल ट्विन डाटाबेस`],
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  };

  const handleExportChat = () => {
    const chatContent = messages
      .map(
        m =>
          `[${m.timestamp || ''}] ${m.sender === 'user' ? 'प्रयोगकर्ता / नागरिक' : 'एआई डिजिटल सहायक'}:\n${m.text}\n${
            m.sources && m.sources.length > 0 ? `स्रोत: ${m.sources.join(', ')}\n` : ''
          }`
      )
      .join('\n---\n\n');

    const blob = new Blob([chatContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${effTenant}_ai_chat_${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderFormattedText = (text: string) => {
    const lines = text.split('\n');
    return (
      <div className="msg-content-wrapper">
        {lines.map((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) return <div key={idx} style={{ height: '0.4rem' }} />;

          // Bold Header matching **...**
          const boldMatch = trimmed.match(/^\*\*(.*?)\*\*(.*)$/);
          if (boldMatch) {
            return (
              <p key={idx} className="msg-header-line">
                <strong>{boldMatch[1]}</strong>
                {boldMatch[2]}
              </p>
            );
          }

          // Bullet list items
          if (trimmed.startsWith('•') || trimmed.startsWith('-')) {
            return (
              <div key={idx} className="msg-bullet-line">
                <span className="bullet-dot">•</span>
                <span>{renderInlineFormatting(trimmed.substring(1).trim())}</span>
              </div>
            );
          }

          // Numbered list items
          const numMatch = trimmed.match(/^([०-९\d]+[.)])\s*(.*)$/);
          if (numMatch) {
            return (
              <div key={idx} className="msg-num-line">
                <span className="num-prefix">{numMatch[1]}</span>
                <span>{renderInlineFormatting(numMatch[2])}</span>
              </div>
            );
          }

          return <p key={idx} className="msg-para-line">{renderInlineFormatting(trimmed)}</p>;
        })}
      </div>
    );
  };

  const renderInlineFormatting = (str: string) => {
    const parts = str.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={pIdx} className="msg-highlight">{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <div className="ai-container">
      {/* ── TOP HEADER ── */}
      <div className="ai-header">
        <div className="ai-header-badge">
          <span className="live-indicator-dot" />
          <span>{palikaName} • प्रशिक्षित एआई ज्ञान भण्डार (RAG Engine v2.4)</span>
        </div>
        <h1>AI Digital Assistant (NLP)</h1>
        <p>गाउँपालिकाको आधिकारिक डिजिटल ट्विन डाटाबेस (Single Source of Truth) सँग जोडिएको स्मार्ट च्याटबोट</p>
      </div>

      {/* ── QUICK PROMPT CHIPS ── */}
      <div className="quick-prompts-bar">
        <span className="quick-prompt-label">
          <MessageSquare size={14} style={{ color: '#264F8B' }} /> द्रुत प्रश्नहरू:
        </span>
        <div className="quick-prompt-scroll">
          {quickPrompts.map((p, idx) => (
            <button
              key={idx}
              className="quick-chip"
              onClick={() => sendMessage(p.query)}
              disabled={isTyping}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="ai-layout">
        {/* ── SIDEBAR: HISTORY & CONTROLS ── */}
        <div className="ai-sidebar">
          <div className="sidebar-top-actions">
            <button className="sidebar-action-btn primary" onClick={handleClearChat} title="नयाँ च्याट सुरु गर्नुहोस्">
              <RotateCcw size={14} /> नयाँ च्याट
            </button>
            <button className="sidebar-action-btn" onClick={handleExportChat} title="कुराकानी डाउनलोड गर्नुहोस्">
              <Download size={14} /> डाउनलोड
            </button>
          </div>

          <h3>
            <History size={16} /> तपाईँका अघिल्ला प्रश्नहरू
          </h3>
          <ul className="ai-history-list">
            {history.map(log => (
              <li
                key={log.id}
                className="ai-history-item"
                onClick={() => sendMessage(log.user_prompt)}
                title="यो प्रश्न पुनः सोध्नुहोस्"
              >
                <div className="history-prompt-text">
                  📝 {log.user_prompt?.length > 32 ? log.user_prompt.substring(0, 32) + '...' : log.user_prompt}
                </div>
              </li>
            ))}
            {history.length === 0 && (
              <li style={{ color: '#718096', fontSize: '0.85rem', padding: '0.75rem' }}>
                कुनै अघिल्ला प्रश्न भेटिएन।
              </li>
            )}
          </ul>

          {/* PALIKA QUICK FACTS WIDGET */}
          <div className="palika-facts-card">
            <h4>
              <Building2 size={14} /> {palikaName} तथ्य (SSoT)
            </h4>
            <div className="facts-grid">
              <div className="fact-item">
                <span className="fact-val">{totalPopulation}</span>
                <span className="fact-lbl">कुल जनसंख्या</span>
              </div>
              <div className="fact-item">
                <span className="fact-val">{totalHouseholds}</span>
                <span className="fact-lbl">घरधुरी</span>
              </div>
              <div className="fact-item">
                <span className="fact-val">{toNepaliDigits(totalWards)} वटा</span>
                <span className="fact-lbl">वडाहरू</span>
              </div>
              <div className="fact-item">
                <span className="fact-val">{activeProjects}</span>
                <span className="fact-lbl">दर्ता योजना (GPS घर: {gpsHouseholds})</span>
              </div>
              <div className="fact-item full">
                <span className="fact-val">{annualBudget}</span>
                <span className="fact-lbl">वार्षिक बजेट (आ.व. {displayFiscalYear})</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── MAIN CHAT VIEW ── */}
        <div className="ai-chat-area">
          <div className="ai-messages">
            {messages.map(msg => (
              <div key={msg.id} className={`msg-wrapper ${msg.sender === 'user' ? 'msg-wrapper-user' : 'msg-wrapper-ai'}`}>
                <div className="msg-avatar">
                  {msg.sender === 'user' ? <User size={18} /> : <Bot size={18} />}
                </div>

                <div className={`msg-bubble ${msg.sender === 'user' ? 'msg-user' : 'msg-ai'}`}>
                  {/* Message formatted body */}
                  <div className="message-text">
                    {renderFormattedText(msg.text)}
                  </div>

                  {/* Sources tag */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="msg-sources-tag">
                      <span className="sources-title">
                        <FileText size={12} /> स्रोत:
                      </span>
                      {msg.sources.map((src, sIdx) => (
                        <span key={sIdx} className="source-badge">
                          {src}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Suggested Quick Actions */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="msg-actions-container">
                      {msg.actions.map((act, aIdx) => (
                        <button
                          key={aIdx}
                          className="msg-action-btn"
                          onClick={() => {
                            if (msg.id === 'init') {
                              if (act.includes('बडापत्र')) navigate('/badapatra');
                              else if (act.includes('प्रोफाइल')) navigate('/profile');
                              else if (act.includes('सिफारिस')) navigate('/citizen-services');
                              else sendMessage(act);
                            } else if (msg.navigationUrl) {
                              navigate(msg.navigationUrl);
                            } else {
                              sendMessage(act);
                            }
                          }}
                        >
                          <ExternalLink size={12} /> {act}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Bubble Footer: Timestamp & Audio controls */}
                  <div className="msg-footer">
                    <span className="timestamp-text">{msg.timestamp}</span>

                    <div className="msg-tools">
                      <button
                        className="tool-icon-btn"
                        onClick={() => handleCopy(msg.id, msg.text)}
                        title="प्रतिलिपि गर्नुहोस्"
                      >
                        {copiedId === msg.id ? <Check size={13} style={{ color: '#48bb78' }} /> : <Copy size={13} />}
                      </button>
                      <button
                        className="tool-icon-btn"
                        onClick={() => handleSpeak(msg.text)}
                        title="आवाजमा सुन्नुहोस् (Listen Speech)"
                      >
                        <Volume2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Typing status indicator */}
            {isTyping && (
              <div className="msg-wrapper msg-wrapper-ai">
                <div className="msg-avatar">
                  <Bot size={18} />
                </div>
                <div className="msg-bubble msg-ai typing-bubble">
                  <div className="typing-dots">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* ── CHAT INPUT COMPONENT ── */}
          <div className="ai-input-area">
            <form
              onSubmit={e => {
                e.preventDefault();
                sendMessage();
              }}
              className="ai-input-form"
            >
              <input
                type="text"
                placeholder={`${palikaName}को बजेट, सेवा, सिफारिस, एम्बुलेन्स, वडा वा पर्यटन सम्बन्धी प्रश्न सोध्नुहोस्...`}
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                disabled={isTyping}
                className="ai-input"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                className="ai-send-btn"
                title="पठाउनुहोस् (Send)"
              >
                <Send size={18} />
              </button>
            </form>
          </div>
        </div>
      </div>
      {confirmModal}
    </div>
  );
}

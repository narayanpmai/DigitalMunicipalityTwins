import { api, getAuthToken, getTenantId } from './client';

export interface AiChatMessage {
  id: string;
  logId?: string | null;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  source?: string;
  confidence?: 'high' | 'medium' | 'low';
  suggestedActions?: string[];
  navigationUrl?: string;
  mode?: string;
  feedback?: 'Positive' | 'Negative' | null;
}

export interface AiChatResponse {
  logId?: string | null;
  answer: string;
  source?: string;
  sources?: string[];
  confidence?: 'high' | 'medium' | 'low';
  suggestedActions?: string[];
  navigationUrl?: string;
  isEstimate?: boolean;
  mode?: string;
}

export const aiApi = {
  chat: async (
    question: string,
    language: 'ne' | 'en' = 'ne',
    options?: {
      sessionId?: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    }
  ): Promise<AiChatResponse> => {
    const historyMsgs = Array.isArray(options?.history) ? options.history.slice(-6) : [];
    const messagesPayload = [...historyMsgs, { role: 'user', content: question }];
    const res: any = await api.post('/chat/', {
      messages: messagesPayload,
      session_id: options?.sessionId || 'session_default',
      language,
    });

    const data = res?.data || res;
    const answerText = data?.reply || data?.answer || 'माफ गर्नुहोला, म यसको उत्तर दिन असमर्थ छु।';
    const sourcesList: string[] = Array.isArray(data?.sources) ? data.sources : [];

    return {
      logId: data?.logId || null,
      answer: answerText,
      source: data?.source || (sourcesList.length > 0 ? sourcesList.join(', ') : undefined),
      sources: sourcesList,
      confidence: data?.confidence || 'high',
      suggestedActions: data?.actions || [],
      navigationUrl: data?.navigationUrl,
      mode: data?.mode || 'live_ssot_db',
    };
  },

  sendFeedback: async (logId: string, feedback: 'Positive' | 'Negative'): Promise<void> => {
    await api.post(`/ai-assistant/logs/${logId}/feedback`, { feedback });
  },

  speakNepali: async (text: string): Promise<void> => {
    const cleanText = (text || '').slice(0, 700).trim();
    if (!cleanText) return;
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const token = getAuthToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const tId = getTenantId();
      if (tId) headers['X-Tenant-Id'] = tId;

      const resp = await fetch('/api/v1/tts/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ text: cleanText, language: 'ne' }),
      });
      if (resp.ok && resp.headers.get('content-type')?.includes('audio')) {
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.onended = () => URL.revokeObjectURL(url);
        await audio.play();
        return;
      }
    } catch {
      // Fallback to browser SpeechSynthesis below
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'ne-NP';
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }
  },
};

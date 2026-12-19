import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, Send, ShieldCheck } from 'lucide-react';
import { ossdApi, type CreateFeedbackPayload } from '../../api/ossd';
import { useTenant } from '../../context/TenantContext';

const LEVELS: Array<{
  code: CreateFeedbackPayload['satisfactionLevel'];
  emoji: string;
  label: string;
  color: string;
  bg: string;
  border: string;
  score: number;
}> = [
  { code: 'very_satisfied', emoji: '🤩', label: 'अति सन्तुष्ट', color: '#15803d', bg: '#dcfce7', border: '#86efac', score: 5 },
  { code: 'satisfied', emoji: '🙂', label: 'सन्तुष्ट', color: '#0369a1', bg: '#e0f2fe', border: '#7dd3fc', score: 4 },
  { code: 'neutral', emoji: '😐', label: 'सामान्य', color: '#b45309', bg: '#fef3c7', border: '#fcd34d', score: 3 },
  { code: 'dissatisfied', emoji: '😞', label: 'असन्तुष्ट', color: '#b91c1c', bg: '#fee2e2', border: '#fca5a5', score: 1 },
];

export const OssdPublicFeedbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { settings } = useTenant();
  const wardParam = Number(searchParams.get('ward') || 0);
  const channelParam = (searchParams.get('channel') as CreateFeedbackPayload['channel']) || 'qr';
  const tokenParam = searchParams.get('token') || '';

  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState<CreateFeedbackPayload>({
    wardNumber: wardParam,
    tokenNo: tokenParam,
    serviceName: '',
    citizenName: '',
    citizenPhone: '',
    isAnonymous: false,
    satisfactionLevel: 'very_satisfied',
    ratingScore: 5,
    channel: channelParam,
    feedbackType: 'feedback',
    comment: '',
  });

  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  const submitMutation = useMutation({
    mutationFn: (payload: CreateFeedbackPayload) => ossdApi.submitFeedback(payload),
    onSuccess: () => {
      setSubmitted(true);
      toast.success('तपाईंको अमूल्य पृष्ठपोषण सफलतापूर्वक दर्ता भयो!');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'पृष्ठपोषण पठाउन सकिएन।');
    },
  });

  if (submitted) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #f0f9ff 0%, #eff6ff 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
        }}
      >
        <div
          style={{
            background: '#fff',
            borderRadius: '18px',
            maxWidth: '460px',
            width: '100%',
            padding: '2.25rem 1.75rem',
            textAlign: 'center',
            boxShadow: '0 10px 30px rgba(15, 76, 129, 0.1)',
          }}
        >
          <CheckCircle2 size={58} style={{ color: '#16a34a', marginBottom: '0.75rem' }} />
          <h2 style={{ margin: '0 0 0.5rem', color: '#0f4c81', fontWeight: 900 }}>धन्यवाद!</h2>
          <p style={{ margin: '0 0 1.25rem', color: '#475569', lineHeight: 1.6 }}>
            एकद्वार सेवाकेन्द्रको सेवा गुणस्तर सुधारका लागि तपाईंको प्रतिक्रिया सुरक्षित रूपमा दर्ता भएको छ।
          </p>
          <button
            onClick={() => {
              setSubmitted(false);
              setForm((prev) => ({ ...prev, comment: '', tokenNo: '' }));
            }}
            style={{
              padding: '0.65rem 1.4rem',
              borderRadius: '10px',
              border: 'none',
              background: '#0f4c81',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            अर्को प्रतिक्रिया पठाउनुहोस्
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
        padding: '1.5rem 1rem',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: '18px',
          maxWidth: '580px',
          width: '100%',
          overflow: 'hidden',
          boxShadow: '0 10px 30px rgba(15, 76, 129, 0.12)',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #0f4c81 0%, #1d4ed8 100%)',
            color: '#fff',
            padding: '1.4rem 1.5rem',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '0.82rem', opacity: 0.9, fontWeight: 600 }}>{palikaName}</div>
          <h1 style={{ margin: '0.25rem 0 0.2rem', fontSize: '1.35rem', fontWeight: 900 }}>
            एकद्वार सेवाकेन्द्र — सेवाग्राही सन्तुष्टि तथा पृष्ठपोषण
          </h1>
          <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>
            दफा ६ बमोजिम स्तर छुट्याइएको डिजिटल पृष्ठपोषण प्रणाली
          </div>
        </div>

        <div style={{ padding: '1.5rem', display: 'grid', gap: '1.1rem' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 800, color: '#0f172a', marginBottom: '0.55rem', fontSize: '0.95rem' }}>
              आजको सेवा प्रवाहप्रति तपाईंको सन्तुष्टि स्तर कस्तो रह्यो? *
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.65rem' }}>
              {LEVELS.map((lv) => {
                const active = form.satisfactionLevel === lv.code;
                return (
                  <button
                    key={lv.code}
                    type="button"
                    onClick={() => setForm({ ...form, satisfactionLevel: lv.code, ratingScore: lv.score })}
                    style={{
                      padding: '0.9rem 0.75rem',
                      borderRadius: '12px',
                      border: active ? `2.5px solid ${lv.color}` : '1.5px solid #e2e8f0',
                      background: active ? lv.bg : '#fff',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.3rem',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span style={{ fontSize: '2rem', lineHeight: 1 }}>{lv.emoji}</span>
                    <span style={{ fontWeight: 800, color: active ? lv.color : '#334155', fontSize: '0.95rem' }}>
                      {lv.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                प्रतिक्रियाको प्रकार
              </label>
              <select
                value={form.feedbackType}
                onChange={(e) => setForm({ ...form, feedbackType: e.target.value as any })}
                style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              >
                <option value="feedback">पृष्ठपोषण (Feedback)</option>
                <option value="suggestion">सुझाव (Suggestion)</option>
                <option value="grievance">गुनासो (Grievance)</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                टोकन नं. (ऐच्छिक)
              </label>
              <input
                type="text"
                placeholder="जस्तै: T-001 वा P-001"
                value={form.tokenNo || ''}
                onChange={(e) => setForm({ ...form, tokenNo: e.target.value })}
                style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
              लिएको सेवा (ऐच्छिक)
            </label>
            <input
              type="text"
              placeholder="जस्तै: नागरिकता सिफारिस / मालपोत / व्यवसाय दर्ता"
              value={form.serviceName || ''}
              onChange={(e) => setForm({ ...form, serviceName: e.target.value })}
              style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
              तपाईंको सुझाव वा गुनासो
            </label>
            <textarea
              rows={3}
              placeholder="सेवा प्रवाह, कर्मचारी व्यवहार, समय वा सुधार गर्नुपर्ने विषय लेख्नुहोस्..."
              value={form.comment || ''}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
              style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', resize: 'vertical' }}
            />
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={Boolean(form.isAnonymous)}
              onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })}
            />
            <ShieldCheck size={16} style={{ color: '#0f4c81' }} /> गोप्य रूपमा (नाम बिना) पठाउनुहोस्
          </label>

          {!form.isAnonymous && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <input
                type="text"
                placeholder="तपाईंको नाम (ऐच्छिक)"
                value={form.citizenName || ''}
                onChange={(e) => setForm({ ...form, citizenName: e.target.value })}
                style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <input
                type="text"
                placeholder="मोबाइल नं. (ऐच्छिक)"
                value={form.citizenPhone || ''}
                onChange={(e) => setForm({ ...form, citizenPhone: e.target.value })}
                style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
            </div>
          )}

          <button
            disabled={submitMutation.isPending}
            onClick={() => submitMutation.mutate(form)}
            style={{
              width: '100%',
              padding: '0.85rem',
              borderRadius: '10px',
              border: 'none',
              background: '#16a34a',
              color: '#fff',
              fontSize: '1rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
            }}
          >
            <Send size={18} /> {submitMutation.isPending ? 'पठाइँदैछ...' : 'प्रतिक्रिया पठाउनुहोस्'}
          </button>
        </div>
      </div>
    </div>
  );
};

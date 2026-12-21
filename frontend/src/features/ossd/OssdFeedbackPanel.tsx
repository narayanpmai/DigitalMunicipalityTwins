import React, { useState } from 'react';
import { escapeHtml } from '../../utils/html';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  MessageSquarePlus,
  Printer,
  QrCode,
  Smile,
  UserCheck,
} from 'lucide-react';
import { ossdApi, type CreateFeedbackPayload, type OssdFeedback } from '../../api/ossd';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number | null | undefined) =>
  String(v ?? '').replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

interface Props {
  wardNumber: number;
}

export const OssdFeedbackPanel: React.FC<Props> = ({ wardNumber }) => {
  const queryClient = useQueryClient();
  const [fiscalYear, setFiscalYear] = useState('२०८३/०८४');
  const [quarter, setQuarter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [showBoxModal, setShowBoxModal] = useState(false);
  const [reviewItem, setReviewItem] = useState<OssdFeedback | null>(null);
  const [officerNotes, setOfficerNotes] = useState('');

  const [boxForm, setBoxForm] = useState<CreateFeedbackPayload>({
    wardNumber,
    serviceName: 'सामान्य सेवा',
    satisfactionLevel: 'satisfied',
    channel: 'feedback_box',
    feedbackType: 'feedback',
    comment: '',
    isAnonymous: true,
    fiscalYear: '२०८३/०८४',
  });

  const { data: report } = useQuery({
    queryKey: ['ossd-feedback-report', fiscalYear, quarter, wardNumber],
    queryFn: () => ossdApi.getQuarterlyFeedbackReport({ fiscalYear, quarter, wardNumber }),
  });

  const { data: feedbacks = [], isLoading } = useQuery({
    queryKey: ['ossd-feedback-list', fiscalYear, quarter, wardNumber, channelFilter],
    queryFn: () =>
      ossdApi.listFeedback({
        fiscalYear,
        quarter,
        wardNumber,
        channel: channelFilter,
      }),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['ossd-feedback-report'] });
    queryClient.invalidateQueries({ queryKey: ['ossd-feedback-list'] });
  };

  const boxMutation = useMutation({
    mutationFn: (payload: CreateFeedbackPayload) => ossdApi.submitFeedback(payload),
    onSuccess: () => {
      toast.success('पृष्ठपोषण पेटिकाको विवरण दर्ता भयो!');
      setShowBoxModal(false);
      setBoxForm((prev) => ({ ...prev, comment: '' }));
      invalidate();
    },
    onError: (err: any) => toast.error(err?.response?.data?.detail || 'दर्ता गर्न सकिएन।'),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string }) =>
      ossdApi.reviewFeedback(id, { status: 'addressed', grievanceOfficerNotes: notes }),
    onSuccess: () => {
      toast.success('गुनासो / पृष्ठपोषण सम्बोधन गरियो!');
      setReviewItem(null);
      setOfficerNotes('');
      invalidate();
    },
    onError: (err: any) => toast.error(err?.response?.data?.detail || 'अद्यावधिक गर्न सकिएन।'),
  });

  const feedbackUrl = `${window.location.origin}/ossd-feedback?ward=${wardNumber}&channel=qr`;

  const printQuarterlyReport = () => {
    if (!report) return;
    const w = window.open('', '_blank', 'width=860,height=720');
    if (!w) return;
    const levelRows = Object.values(report.bySatisfactionLevel)
      .map((l) => `<tr><td>${escapeHtml(l.labelNp)}</td><td>${toNp(l.count)}</td><td>${toNp(l.pct)}%</td></tr>`)
      .join('');
    const chRows = Object.values(report.byChannel)
      .map((c) => `<tr><td>${escapeHtml(c.labelNp)}</td><td>${toNp(c.count)}</td><td>${toNp(c.pct)}%</td></tr>`)
      .join('');
    w.document.write(`
      <html><head><title>त्रैमासिक पृष्ठपोषण तथा गुनासो प्रतिवेदन</title>
      <style>
        body { font-family: sans-serif; padding: 28px; color: #0f172a; line-height: 1.6; }
        h1, h2 { text-align: center; margin: 4px 0; }
        table { width: 100%; border-collapse: collapse; margin: 14px 0; }
        th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-size: 13px; }
        th { background: #f1f5f9; }
        .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 14px 0; }
        .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; text-align: center; }
      </style></head><body>
        <h2>एकद्वार सेवाकेन्द्र (OSSD)</h2>
        <h1>त्रैमासिक पृष्ठपोषण तथा गुनासो व्यवस्थापन प्रतिवेदन</h1>
        <div style="text-align:center;font-size:13px;color:#475569;">
          दफा ६(४) बमोजिम कार्यपालिकामा पेस गरिने प्रतिवेदन • आ.व. ${escapeHtml(report.fiscalYear)} • त्रैमास: ${report.quarter === 'all' ? 'सबै' : escapeHtml(report.quarter)}
        </div>
        <div class="grid">
          <div class="box"><div>जम्मा पृष्ठपोषण</div><b>${toNp(report.totalFeedbacks)}</b></div>
          <div class="box"><div>सेवाग्राही सन्तुष्टि दर</div><b>${toNp(report.satisfactionRatePct)}% (${toNp(report.avgRatingOutOf5)}/५)</b></div>
          <div class="box"><div>गुनासो समाधान दर</div><b>${toNp(report.grievanceMetrics.resolutionRatePct)}%</b></div>
        </div>
        <h3>१. स्तर छुट्याइएको सेवाग्राही सन्तुष्टि विवरण</h3>
        <table><thead><tr><th>सन्तुष्टि स्तर</th><th>संख्या</th><th>प्रतिशत</th></tr></thead><tbody>${levelRows}</tbody></table>
        <h3>२. प्रतिक्रिया संयन्त्र (बाकस / QR / अनलाइन) प्रयोग दर</h3>
        <table><thead><tr><th>माध्यम</th><th>संख्या</th><th>प्रयोग दर</th></tr></thead><tbody>${chRows}</tbody></table>
        <h3>३. गुनासो व्यवस्थापन अवस्था</h3>
        <p>कुल गुनासो: <b>${toNp(report.grievanceMetrics.totalGrievances)}</b> | समाधान भएका: <b>${toNp(report.grievanceMetrics.resolvedGrievances)}</b> | समाधान औसत समय: <b>${toNp(report.grievanceMetrics.avgResolutionHours)} घण्टा</b></p>
        ${report.grievanceOfficer ? `<p><b>गुनासो सुन्ने अधिकारी:</b> ${escapeHtml(report.grievanceOfficer.fullName)} (${escapeHtml(report.grievanceOfficer.designation)})</p>` : ''}
        <div style="margin-top:40px;display:flex;justify-content:space-between;">
          <div>तैयार गर्ने (गुनासो अधिकृत): ________________</div>
          <div>प्रमाणित गर्ने (प्रमुख प्रशासकीय अधिकृत): ________________</div>
        </div>
        <script>window.print();</script>
      </body></html>
    `);
    w.document.close();
  };

  return (
    <div style={{ display: 'grid', gap: '1.1rem' }}>
      {/* Top Toolbar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          background: '#fff',
          padding: '0.9rem 1.1rem',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          <select
            value={fiscalYear}
            onChange={(e) => setFiscalYear(e.target.value)}
            style={{ padding: '0.45rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600 }}
          >
            <option value="२०८३/०८४">आ.व. २०८३/०८४</option>
            <option value="२०८२/०८३">आ.व. २०८२/०८३</option>
          </select>
          <select
            value={quarter}
            onChange={(e) => setQuarter(e.target.value)}
            style={{ padding: '0.45rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600 }}
          >
            <option value="all">सबै त्रैमास (वार्षिक)</option>
            <option value="Q1">प्रथम त्रैमास (Q1)</option>
            <option value="Q2">दोस्रो त्रैमास (Q2)</option>
            <option value="Q3">तेस्रो त्रैमास (Q3)</option>
            <option value="Q4">चौथो त्रैमास (Q4)</option>
          </select>
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            style={{ padding: '0.45rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
          >
            <option value="all">सबै माध्यम</option>
            <option value="qr">QR कोड</option>
            <option value="online">अनलाइन प्रणाली</option>
            <option value="feedback_box">पृष्ठपोषण पेटिका (भौतिक)</option>
            <option value="help_desk">सहायता डेस्क</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          <a
            href={feedbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.5rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #0284c7',
              color: '#0369a1',
              background: '#f0f9ff',
              fontWeight: 700,
              fontSize: '0.84rem',
              textDecoration: 'none',
            }}
          >
            <QrCode size={15} /> QR प्रतिक्रिया पृष्ठ <ExternalLink size={12} />
          </a>

          <button
            onClick={() => setShowBoxModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.5rem 0.9rem',
              borderRadius: '8px',
              border: 'none',
              background: '#0f4c81',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            <MessageSquarePlus size={15} /> पेटिका प्रविष्टि (भौतिक)
          </button>

          <button
            onClick={printQuarterlyReport}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.5rem 0.9rem',
              borderRadius: '8px',
              border: 'none',
              background: '#16a34a',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            <Printer size={15} /> त्रैमासिक प्रतिवेदन प्रिन्ट (दफा ६(४))
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
            <span>सेवाग्राही सन्तुष्टि दर</span>
            <Smile size={18} style={{ color: '#16a34a' }} />
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#16a34a', marginTop: '0.3rem' }}>
            {toNp(report?.satisfactionRatePct ?? 0)}%
          </div>
          <div style={{ fontSize: '0.78rem', color: '#475569' }}>
            औसत स्कोर: {toNp(report?.avgRatingOutOf5 ?? 0)} / ५ ({toNp(report?.totalFeedbacks ?? 0)} प्रतिक्रिया)
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
            <span>गुनासो समाधान दर</span>
            <ClipboardCheck size={18} style={{ color: '#0f4c81' }} />
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0f4c81', marginTop: '0.3rem' }}>
            {toNp(report?.grievanceMetrics?.resolutionRatePct ?? 100)}%
          </div>
          <div style={{ fontSize: '0.78rem', color: '#475569' }}>
            औसत समाधान समय: {toNp(report?.grievanceMetrics?.avgResolutionHours ?? 0)} घण्टा
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
            <span>प्रतिक्रिया माध्यम प्रयोग दर</span>
            <QrCode size={18} style={{ color: '#7c3aed' }} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.45rem' }}>
            {report &&
              Object.entries(report.byChannel).map(([code, ch]) => (
                <span
                  key={code}
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    background: '#f1f5f9',
                    padding: '0.18rem 0.5rem',
                    borderRadius: '999px',
                    color: '#334155',
                  }}
                >
                  {ch.labelNp}: {toNp(ch.pct)}%
                </span>
              ))}
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
            <span>गुनासो सुन्ने अधिकारी (दफा ६(५))</span>
            <UserCheck size={18} style={{ color: '#d97706' }} />
          </div>
          <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0f172a', marginTop: '0.35rem' }}>
            {report?.grievanceOfficer?.fullName || 'तोकिएको छैन (कर्मचारी प्रोफाइलबाट तोक्नुहोस्)'}
          </div>
          {report?.grievanceOfficer?.phone && (
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>सम्पर्क: {report.grievanceOfficer.phone}</div>
          )}
        </div>
      </div>

      {/* Feedback List Table */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
              <th style={{ padding: '0.75rem' }}>सन्तुष्टि स्तर</th>
              <th style={{ padding: '0.75rem' }}>माध्यम</th>
              <th style={{ padding: '0.75rem' }}>सेवा / टोकन</th>
              <th style={{ padding: '0.75rem' }}>प्रतिक्रिया / गुनासो</th>
              <th style={{ padding: '0.75rem' }}>अवस्था</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>कार्य</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</td>
              </tr>
            ) : feedbacks.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                  कुनै पृष्ठपोषण अभिलेख फेला परेन।
                </td>
              </tr>
            ) : (
              feedbacks.map((fb) => (
                <tr key={fb.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.75rem', fontWeight: 800 }}>
                    <span
                      style={{
                        padding: '0.2rem 0.6rem',
                        borderRadius: '999px',
                        fontSize: '0.78rem',
                        background:
                          fb.satisfactionLevel === 'very_satisfied'
                            ? '#dcfce7'
                            : fb.satisfactionLevel === 'satisfied'
                            ? '#e0f2fe'
                            : fb.satisfactionLevel === 'neutral'
                            ? '#fef3c7'
                            : '#fee2e2',
                        color:
                          fb.satisfactionLevel === 'very_satisfied'
                            ? '#166534'
                            : fb.satisfactionLevel === 'satisfied'
                            ? '#0369a1'
                            : fb.satisfactionLevel === 'neutral'
                            ? '#92400e'
                            : '#991b1b',
                      }}
                    >
                      {fb.satisfactionLabelNp} ({toNp(fb.ratingScore)}/५)
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem' }}>{fb.channelLabelNp}</td>
                  <td style={{ padding: '0.75rem' }}>
                    <div style={{ fontWeight: 700 }}>{fb.serviceName}</div>
                    {fb.tokenNo && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>टोकन: {fb.tokenNo}</div>}
                  </td>
                  <td style={{ padding: '0.75rem', maxWidth: '340px' }}>
                    <div>{fb.comment || '—'}</div>
                    {fb.grievanceOfficerNotes && (
                      <div style={{ fontSize: '0.75rem', color: '#15803d', marginTop: '0.2rem' }}>
                        सम्बोधन: {fb.grievanceOfficerNotes}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '0.75rem' }}>
                    <span
                      style={{
                        padding: '0.18rem 0.55rem',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        background: fb.status === 'addressed' ? '#dcfce7' : '#fef3c7',
                        color: fb.status === 'addressed' ? '#166534' : '#92400e',
                      }}
                    >
                      {fb.status === 'addressed' ? 'सम्बोधन भयो' : 'प्राप्त'}
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                    {fb.status !== 'addressed' && (
                      <button
                        onClick={() => {
                          setReviewItem(fb);
                          setOfficerNotes(fb.grievanceOfficerNotes || '');
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          padding: '0.35rem 0.65rem',
                          borderRadius: '6px',
                          border: 'none',
                          background: '#0f4c81',
                          color: '#fff',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <CheckCircle2 size={13} /> सम्बोधन गर्नुहोस्
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Physical Feedback Box Entry Modal */}
      {showBoxModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div style={{ background: '#fff', borderRadius: '14px', width: '100%', maxWidth: '480px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', color: '#0f4c81', fontWeight: 800 }}>
              भौतिक "स्तर छुट्याइएको पृष्ठपोषण पेटिका" प्रविष्टि
            </h3>
            <div style={{ display: 'grid', gap: '0.8rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  सन्तुष्टि स्तर *
                </label>
                <select
                  value={boxForm.satisfactionLevel}
                  onChange={(e) => setBoxForm({ ...boxForm, satisfactionLevel: e.target.value as any })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                >
                  <option value="very_satisfied">अति सन्तुष्ट (५)</option>
                  <option value="satisfied">सन्तुष्ट (४)</option>
                  <option value="neutral">सामान्य (३)</option>
                  <option value="dissatisfied">असन्तुष्ट (१)</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  सेवाको नाम
                </label>
                <input
                  type="text"
                  value={boxForm.serviceName || ''}
                  onChange={(e) => setBoxForm({ ...boxForm, serviceName: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  पर्चीमा लेखिएको प्रतिक्रिया / सुझाव
                </label>
                <textarea
                  rows={3}
                  value={boxForm.comment || ''}
                  onChange={(e) => setBoxForm({ ...boxForm, comment: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.2rem' }}>
              <button
                onClick={() => setShowBoxModal(false)}
                style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
              >
                रद्द
              </button>
              <button
                disabled={boxMutation.isPending}
                onClick={() => boxMutation.mutate({ ...boxForm, wardNumber, fiscalYear })}
                style={{ padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', background: '#0f4c81', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                दर्ता गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grievance Officer Review Modal */}
      {reviewItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div style={{ background: '#fff', borderRadius: '14px', width: '100%', maxWidth: '460px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 0.5rem', color: '#0f4c81', fontWeight: 800 }}>
              पृष्ठपोषण / गुनासो सम्बोधन (गुनासो अधिकृत)
            </h3>
            <p style={{ fontSize: '0.84rem', color: '#475569', background: '#f8fafc', padding: '0.65rem', borderRadius: '8px' }}>
              {reviewItem.comment || reviewItem.satisfactionLabelNp}
            </p>
            <textarea
              rows={3}
              placeholder="गरिएको कारबाही वा सुधारको टिप्पणी लेख्नुहोस्..."
              value={officerNotes}
              onChange={(e) => setOfficerNotes(e.target.value)}
              style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '0.5rem' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button
                onClick={() => setReviewItem(null)}
                style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
              >
                रद्द
              </button>
              <button
                disabled={reviewMutation.isPending}
                onClick={() => reviewMutation.mutate({ id: reviewItem.id, notes: officerNotes })}
                style={{ padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', background: '#16a34a', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                सम्बोधन सुरक्षित गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

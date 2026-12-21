import React, { useState } from 'react';
import { escapeHtml } from '../../utils/html';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  BarChart3,
  CheckCircle2,
  Edit3,
  FileText,
  Printer,
  Save,
  TrendingDown,
  XCircle,
} from 'lucide-react';
import { ossdApi } from '../../api/ossd';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number | null | undefined) =>
  String(v ?? '').replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

const BoolChip: React.FC<{ val?: boolean; label: string }> = ({ val, label }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0.45rem 0.65rem',
      borderRadius: '8px',
      background: val ? '#f0fdf4' : '#fef2f2',
      border: `1px solid ${val ? '#bbf7d0' : '#fecaca'}`,
      fontSize: '0.82rem',
    }}
  >
    <span style={{ color: '#1e293b', fontWeight: 600 }}>{label}</span>
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 800, color: val ? '#15803d' : '#b91c1c' }}>
      {val ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
      {val ? 'छ' : 'छैन'}
    </span>
  </div>
);

interface Props {
  wardNumber: number;
}

export const OssdKpiReportPanel: React.FC<Props> = ({ wardNumber }) => {
  const queryClient = useQueryClient();
  const [fiscalYear, setFiscalYear] = useState('२०८३/०८४');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showReportPreview, setShowReportPreview] = useState(false);
  const [editDraft, setEditDraft] = useState<any>(null);

  const { data: kpiData, isLoading } = useQuery({
    queryKey: ['ossd-kpi-dashboard', fiscalYear, wardNumber],
    queryFn: () => ossdApi.getKpiDashboard({ fiscalYear, wardNumber }),
  });

  const { data: progressReport } = useQuery({
    queryKey: ['ossd-progress-report', fiscalYear, wardNumber],
    queryFn: () => ossdApi.getMinistryProgressReport({ fiscalYear, wardNumber }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: Record<string, any>) => ossdApi.updateAnnualAssessment(payload),
    onSuccess: () => {
      toast.success('अनुसूची-६ र अनुसूची-७ को विवरण अद्यावधिक भयो!');
      setShowEditModal(false);
      queryClient.invalidateQueries({ queryKey: ['ossd-kpi-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['ossd-progress-report'] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.detail || 'अद्यावधिक गर्न सकिएन।'),
  });

  const openEditModal = () => {
    if (!kpiData?.assessment) return;
    setEditDraft(JSON.parse(JSON.stringify(kpiData.assessment)));
    setShowEditModal(true);
  };

  const printMinistryReport = () => {
    if (!progressReport) return;
    const w = window.open('', '_blank', 'width=900,height=780');
    if (!w) return;
    const secHtml = progressReport.sections
      .map(
        (s) => `
        <div style="margin-bottom:14px;">
          <h3 style="margin:0 0 4px;font-size:14px;color:#0f4c81;">${toNp(s.no)}. ${escapeHtml(s.title)}</h3>
          <p style="margin:0;font-size:13px;line-height:1.65;color:#1e293b;">${escapeHtml(s.content || '—')}</p>
        </div>`
      )
      .join('');
    w.document.write(`
      <html><head><title>अनुसूची-७: एकद्वार सेवाकेन्द्र वार्षिक प्रगति प्रतिवेदन</title>
      <style>
        body { font-family: sans-serif; padding: 30px 36px; color: #0f172a; }
        .hdr { text-align: center; border-bottom: 2px solid #0f4c81; padding-bottom: 12px; margin-bottom: 18px; }
      </style></head><body>
        <div class="hdr">
          <div style="font-size:13px;font-weight:700;">अनुसूची-७ (दफा १५ को उपदफा (३) सँग सम्बन्धित)</div>
          <h1 style="margin:6px 0;font-size:20px;">एकद्वार सेवाकेन्द्र सञ्चालनको वार्षिक प्रगति प्रतिवेदन</h1>
          <div style="font-size:13px;color:#475569;">
            आर्थिक वर्ष: ${escapeHtml(progressReport.fiscalYear)} • ${wardNumber === 0 ? 'पालिका एकद्वार सेवाकेन्द्र' : `वडा नं. ${toNp(wardNumber)}`}
          </div>
        </div>
        ${secHtml}
        <div style="margin-top:42px;display:flex;justify-content:space-between;font-size:13px;">
          <div>तयार गर्ने (एकद्वार सेवाकेन्द्र संयोजक): ________________</div>
          <div>प्रमाणित गर्ने (प्रमुख प्रशासकीय अधिकृत): ________________</div>
        </div>
        <script>window.print();</script>
      </body></html>
    `);
    w.document.close();
  };

  if (isLoading || !kpiData?.domains) {
    return (
      <div style={{ background: '#fff', padding: '2rem', borderRadius: '12px', textAlign: 'center', color: '#64748b' }}>
        अनुसूची-६ KPI ड्यासबोर्ड लोड हुँदैछ...
      </div>
    );
  }

  const d = kpiData.domains;
  const d1 = d['1_serviceAccessDelivery'];
  const d2 = d['2_citizenSatisfaction'];
  const d3 = d['3_transparencyAccountability'];
  const d4 = d['4_hrInternalEfficiency'];
  const d5 = d['5_digitalIctUsage'];
  const d6 = d['6_inclusionCitizenFriendly'];
  const d7 = d['7_financialSustainability'];
  const d8 = d['8_coordinationMonitoringImprovement'];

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
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 800, color: '#0f4c81', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <BarChart3 size={18} /> अनुसूची-६ (८-क्षेत्र KPI) र अनुसूची-७ (२०-बुँदे प्रतिवेदन)
          </span>
          <select
            value={fiscalYear}
            onChange={(e) => setFiscalYear(e.target.value)}
            style={{ padding: '0.45rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600 }}
          >
            <option value="२०८३/०८४">आ.व. २०८३/०८४</option>
            <option value="२०८२/०८३">आ.व. २०८२/०८३</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          <button
            onClick={openEditModal}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.5rem 0.9rem',
              borderRadius: '8px',
              border: '1px solid #0f4c81',
              background: '#eff6ff',
              color: '#0f4c81',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            <Edit3 size={15} /> आधारभूत विवरण / चेकलिस्ट सम्पादन
          </button>

          <button
            onClick={() => setShowReportPreview((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.5rem 0.9rem',
              borderRadius: '8px',
              border: 'none',
              background: '#7c3aed',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            <FileText size={15} /> {showReportPreview ? 'KPI ड्यासबोर्ड हेर्नुहोस्' : '२०-बुँदे प्रतिवेदन पूर्वावलोकन'}
          </button>

          <button
            onClick={printMinistryReport}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.5rem 0.95rem',
              borderRadius: '8px',
              border: 'none',
              background: '#16a34a',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            <Printer size={15} /> अनुसूची-७ प्रतिवेदन प्रिन्ट (मन्त्रालय)
          </button>
        </div>
      </div>

      {/* Before vs After Highlight Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #ecfdf5 0%, #eff6ff 100%)',
          border: '1px solid #a7f3d0',
          borderRadius: '14px',
          padding: '1rem 1.25rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '1rem',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#047857' }}>OSSD स्थापना अघिको औसत सेवा समय</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#64748b' }}>
            {toNp(d1.preOssdAvgServiceMinutes)} मिनेट
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f4c81' }}>OSSD स्थापना पछिको औसत सेवा समय</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#0f4c81' }}>
            {toNp(d1.postOssdAvgServiceMinutes)} मिनेट
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#15803d', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <TrendingDown size={16} /> समय बचत / सुधार दर
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#15803d' }}>
            {toNp(d1.timeReductionPct)}% छिटो
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#7c3aed' }}>तोकिएको समय (SLA) पालना</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#7c3aed' }}>
            {toNp(d1.slaCompliancePct)}%
          </div>
        </div>
      </div>

      {showReportPreview && progressReport ? (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.5rem' }}>
          <h2 style={{ margin: '0 0 0.25rem', color: '#0f4c81', fontWeight: 900 }}>
            अनुसूची-७: एकद्वार सेवाकेन्द्र सञ्चालनको २०-बुँदे वार्षिक प्रगति प्रतिवेदन
          </h2>
          <p style={{ margin: '0 0 1.25rem', fontSize: '0.84rem', color: '#64748b' }}>
            दफा १५ को उपदफा (३) बमोजिम मन्त्रालयमा पेस गरिने ढाँचा • आ.व. {progressReport.fiscalYear}
          </p>
          <div style={{ display: 'grid', gap: '0.85rem' }}>
            {progressReport.sections.map((s) => (
              <div key={s.no} style={{ padding: '0.85rem 1rem', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontWeight: 800, color: '#0f4c81', fontSize: '0.92rem' }}>
                  {toNp(s.no)}. {s.title}
                </div>
                <div style={{ marginTop: '0.3rem', fontSize: '0.86rem', color: '#334155', lineHeight: 1.6 }}>
                  {s.content}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* 8 Statutory KPI Domain Cards (अनुसूची-६) */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: '1rem' }}>
          {/* Domain 1 */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.96rem', fontWeight: 800, color: '#0f4c81' }}>{d1.titleNp}</h3>
            <div style={{ display: 'grid', gap: '0.45rem', fontSize: '0.85rem', color: '#334155' }}>
              <div>• कुल सेवा मध्ये OSSD बाट प्रवाह: <b>{toNp(d1.ossdCoveredServices)} / {toNp(d1.totalPalikaServices)}</b></div>
              <div>• प्रणाली मार्फत जारी टोकन: <b>{toNp(d1.ossdDeliveredTokensCount)}</b></div>
              <div>• दैनिक औसत सेवाग्राही संख्या: <b>{toNp(d1.dailyAvgCitizens)}</b></div>
              <div>• तोकिएको समय (SLA) मा सम्पन्न: <b>{toNp(d1.withinSlaCount)} ({toNp(d1.slaCompliancePct)}%)</b></div>
            </div>
          </div>

          {/* Domain 2 */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.96rem', fontWeight: 800, color: '#0f4c81' }}>{d2.titleNp}</h3>
            <div style={{ display: 'grid', gap: '0.45rem', fontSize: '0.85rem', color: '#334155' }}>
              <div>• सेवाग्राही सन्तुष्टि दर: <b>{toNp(d2.satisfactionRatePct)}% ({toNp(d2.avgRatingOutOf5)}/५)</b></div>
              <div>• कुल गुनासो / समाधान: <b>{toNp(d2.resolvedGrievances)} / {toNp(d2.totalGrievances)} ({toNp(d2.grievanceResolutionPct)}%)</b></div>
              <div>• QR प्रयोग दर: <b>{toNp(d2.channelUsage?.qr?.pct ?? 0)}%</b> | पेटिका: <b>{toNp(d2.channelUsage?.feedback_box?.pct ?? 0)}%</b></div>
            </div>
          </div>

          {/* Domain 3 */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.96rem', fontWeight: 800, color: '#0f4c81' }}>{d3.titleNp}</h3>
            <div style={{ display: 'grid', gap: '0.4rem' }}>
              <BoolChip val={d3.charterPubliclyDisplayed} label="नागरिक बडापत्र सार्वजनिक रूपमा राखिएको" />
              <BoolChip val={d3.feeTimeProcessPublic} label="सेवा शुल्क, समय र प्रक्रिया सार्वजनिक" />
              <BoolChip val={d3.charterAccessibleToAll} label="नागरिक बडापत्रमा सबैको पहुँच" />
              <BoolChip val={d3.periodicReportPublic} label="आवधिक सेवा प्रवाह प्रतिवेदन सार्वजनिक" />
            </div>
          </div>

          {/* Domain 4 */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.96rem', fontWeight: 800, color: '#0f4c81' }}>{d4.titleNp}</h3>
            <div style={{ display: 'grid', gap: '0.45rem', fontSize: '0.85rem', color: '#334155' }}>
              <div>• कार्यरत कर्मचारी: स्थायी <b>{toNp(d4.permanentStaff)}</b>, करार <b>{toNp(d4.contractStaff)}</b>, अन्य <b>{toNp(d4.otherStaff)}</b></div>
              <div>• तालिम प्राप्त कर्मचारी: <b>{toNp(d4.trainedStaffPct)}%</b></div>
              <div>• कर्मचारी अनुपस्थित दर: <b>{toNp(d4.absenteeRatePct)}%</b></div>
              <div>• कर्मचारी सन्तुष्टि स्तर: <b>{toNp(d4.staffSatisfactionPct)}%</b></div>
            </div>
          </div>

          {/* Domain 5 */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.96rem', fontWeight: 800, color: '#0f4c81' }}>{d5.titleNp}</h3>
            <div style={{ display: 'grid', gap: '0.45rem', fontSize: '0.85rem', color: '#334155' }}>
              <div>• डिजिटल प्रणाली प्रयोग गरी प्रवाह सेवा: <b>{toNp(d5.digitalDeliveryPct)}%</b></div>
              <div>• अनलाइन आवेदन/ट्र्याकिङ उपलब्ध सेवा: <b>{toNp(d5.onlineApplicationServicesCount)}</b></div>
              <div>• अनलाइन भुक्तानी सुविधा उपलब्ध सेवा: <b>{toNp(d5.onlinePaymentServicesCount)}</b></div>
              <div>• प्रणाली सम्बन्धी गुनासो संख्या: <b>{toNp(d5.systemRelatedGrievancesCount)}</b></div>
            </div>
          </div>

          {/* Domain 6 */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.96rem', fontWeight: 800, color: '#0f4c81' }}>{d6.titleNp}</h3>
            <div style={{ display: 'grid', gap: '0.4rem' }}>
              <BoolChip val={d6.disabilityFriendlyInfra} label="अपाङ्गता-मैत्री पूर्वाधार उपलब्धता" />
              <BoolChip val={d6.genderSeniorFriendlyFacility} label="लैङ्गिक तथा ज्येष्ठ नागरिक-मैत्री सुविधा" />
              <BoolChip val={d6.helpDeskAssistantAvailable} label="सहायता कक्ष वा सहयोगी व्यक्ति" />
              <div style={{ fontSize: '0.84rem', color: '#334155', marginTop: '0.2rem' }}>
                • सहायता प्राप्त गर्ने सेवाग्राही संख्या: <b>{toNp(d6.assistedCitizensCount)} जना</b>
              </div>
            </div>
          </div>

          {/* Domain 7 */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.96rem', fontWeight: 800, color: '#0f4c81' }}>{d7.titleNp}</h3>
            <div style={{ display: 'grid', gap: '0.45rem', fontSize: '0.85rem', color: '#334155' }}>
              <div>• वार्षिक बजेट / खर्च: रू. <b>{toNp(d7.annualBudgetNpr)}</b> / रू. <b>{toNp(d7.annualExpenseNpr)}</b></div>
              <div>• स्थानीय स्रोतबाट व्यहोरेको खर्च: <b>{toNp(d7.localSourceSharePct)}%</b></div>
              <div>• सेवा शुल्कबाट प्राप्त राजस्व: रू. <b>{toNp(d7.serviceFeeRevenueNpr)}</b></div>
              <BoolChip val={d7.hasBusinessPlan} label="दिगो सञ्चालन योजना (Business Plan)" />
            </div>
          </div>

          {/* Domain 8 */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.96rem', fontWeight: 800, color: '#0f4c81' }}>{d8.titleNp}</h3>
            <div style={{ display: 'grid', gap: '0.45rem', fontSize: '0.85rem', color: '#334155' }}>
              <div>• समन्वय समिति बैठक संख्या: <b>{toNp(d8.quarterlyMeetingsCount)}</b></div>
              <div>• एकद्वार सेवाकेन्द्रको अनुगमन: <b>{toNp(d8.monitoringVisitsCount)} पटक</b></div>
              <div>• पहिचान गरिएका सुधार र कार्यान्वयन: <b>{toNp(d8.identifiedImprovements)} ({toNp(d8.implementedImprovementsPct)}%)</b></div>
              <div>• सङ्घ/प्रदेश समन्वय क्रियाकलाप: <b>{toNp(d8.federalProvincialActivitiesCount)}</b></div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Assessment Baseline & Narrative Modal */}
      {showEditModal && editDraft && (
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
          <div style={{ background: '#fff', borderRadius: '14px', width: '100%', maxWidth: '640px', maxHeight: '88vh', overflowY: 'auto', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#0f4c81', fontWeight: 800 }}>
              अनुसूची-६ आधारभूत सूचक तथा अनुसूची-७ विवरण सम्पादन ({fiscalYear})
            </h3>
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.65rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700 }}>स्थापना अघि औसत समय (मि.)</label>
                  <input
                    type="number"
                    value={editDraft.preOssdAvgServiceMinutes}
                    onChange={(e) => setEditDraft({ ...editDraft, preOssdAvgServiceMinutes: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700 }}>कुल पालिका सेवा</label>
                  <input
                    type="number"
                    value={editDraft.totalPalikaServicesCount}
                    onChange={(e) => setEditDraft({ ...editDraft, totalPalikaServicesCount: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700 }}>OSSD समेटिएका सेवा</label>
                  <input
                    type="number"
                    value={editDraft.ossdCoveredServicesCount}
                    onChange={(e) => setEditDraft({ ...editDraft, ossdCoveredServicesCount: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700 }}>वार्षिक खर्च (रू.)</label>
                  <input
                    type="number"
                    value={editDraft.financialMetrics?.annualExpenseNpr ?? 0}
                    onChange={(e) =>
                      setEditDraft({
                        ...editDraft,
                        financialMetrics: { ...editDraft.financialMetrics, annualExpenseNpr: Number(e.target.value) },
                      })
                    }
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700 }}>सेवा शुल्क राजस्व (रू.)</label>
                  <input
                    type="number"
                    value={editDraft.financialMetrics?.serviceFeeRevenueNpr ?? 0}
                    onChange={(e) =>
                      setEditDraft({
                        ...editDraft,
                        financialMetrics: { ...editDraft.financialMetrics, serviceFeeRevenueNpr: Number(e.target.value) },
                      })
                    }
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700 }}>प्रमुख उपलब्धिहरू (बुँदा १६)</label>
                <textarea
                  rows={2}
                  value={editDraft.narrativeSections?.keyAchievements || ''}
                  onChange={(e) =>
                    setEditDraft({
                      ...editDraft,
                      narrativeSections: { ...editDraft.narrativeSections, keyAchievements: e.target.value },
                    })
                  }
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700 }}>चुनौती र सुधार कार्ययोजना (बुँदा १७–१८)</label>
                <textarea
                  rows={2}
                  value={editDraft.narrativeSections?.improvementPlan || ''}
                  onChange={(e) =>
                    setEditDraft({
                      ...editDraft,
                      narrativeSections: { ...editDraft.narrativeSections, improvementPlan: e.target.value },
                    })
                  }
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.2rem' }}>
              <button
                onClick={() => setShowEditModal(false)}
                style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
              >
                रद्द
              </button>
              <button
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate({ ...editDraft, fiscalYear, wardNumber })}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', background: '#0f4c81', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                <Save size={15} /> सुरक्षित गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { escapeHtml } from '../../utils/html';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Plus,
  Printer,
  Save,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react';
import { ossdApi } from '../../api/ossd';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { getNepalTodayBs } from '../../utils/nepaliCalendar';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number | null | undefined) =>
  String(v ?? '').replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

interface Props {
  wardNumber: number;
}

export const OssdGovernancePanel: React.FC<Props> = ({ wardNumber }) => {
  const queryClient = useQueryClient();
  const { activeFiscalYear } = useFiscalYear();
  const currentFy = activeFiscalYear || '२०८३/०८४';
  const [subTab, setSubTab] = useState<'roster' | 'committee' | 'onboarding' | 'maintenance'>('roster');

  // Roster form state
  const [rosterForm, setRosterForm] = useState({
    staffName: '',
    designation: '',
    ossdRole: 'ossd_assistant',
    deskCode: 'help_desk',
    shiftLabel: 'आइतबार–शुक्रबार (१०:००–१७:००)',
    backupStaffName: '',
    contactPhone: '',
    isTrained: true,
  });

  // Committee meeting state
  const [meetingForm, setMeetingForm] = useState({
    fiscalYear: currentFy,
    meetingDateBs: getNepalTodayBs(),
    chairpersonName: '',
    rotatingWardChairWard: 1,
    rotatingWardChairName: '',
    femaleExecutiveMember: '',
    memberSecretaryName: '',
    agenda: '',
    decisions: '',
    improvementsIdentified: 2,
    improvementsImplemented: 2,
  });

  // Onboarding form (अनुसूची-५)
  const [onboardingForm, setOnboardingForm] = useState<any>(null);

  // Maintenance notice state
  const [maintForm, setMaintForm] = useState({
    title: 'प्रणाली नियमित मर्मत सम्भार पूर्व-सूचना',
    message: '',
    scheduledWindow: '',
  });

  const { data: rosterData } = useQuery({
    queryKey: ['ossd-roster', wardNumber],
    queryFn: () => ossdApi.getRoster(wardNumber),
  });

  const { data: committeeData } = useQuery({
    queryKey: ['ossd-committee', currentFy],
    queryFn: () => ossdApi.getCommitteeMeetings(currentFy),
  });

  const { data: onboardingData } = useQuery({
    queryKey: ['ossd-onboarding'],
    queryFn: () => ossdApi.getOnboardingForm(),
  });

  const { data: activeMaint = [] } = useQuery({
    queryKey: ['ossd-maintenance-active'],
    queryFn: () => ossdApi.getActiveMaintenance(),
  });

  useEffect(() => {
    if (onboardingData && !onboardingForm) {
      setOnboardingForm(onboardingData);
    }
  }, [onboardingData, onboardingForm]);

  useEffect(() => {
    if (committeeData?.nextSuggestedWardRotation) {
      setMeetingForm((prev) => ({
        ...prev,
        rotatingWardChairWard: committeeData.nextSuggestedWardRotation,
      }));
    }
  }, [committeeData?.nextSuggestedWardRotation]);

  const addRosterMut = useMutation({
    mutationFn: () => ossdApi.createRosterEntry({ ...rosterForm, wardNumber }),
    onSuccess: () => {
      toast.success('आलोपालो कार्यतालिकामा कर्मचारी थपियो!');
      setRosterForm((prev) => ({ ...prev, staffName: '', designation: '', backupStaffName: '', contactPhone: '' }));
      queryClient.invalidateQueries({ queryKey: ['ossd-roster'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'थप्न सकिएन।'),
  });

  const delRosterMut = useMutation({
    mutationFn: (id: string) => ossdApi.deleteRosterEntry(id),
    onSuccess: () => {
      toast.success('हटाइयो।');
      queryClient.invalidateQueries({ queryKey: ['ossd-roster'] });
    },
  });

  const addMeetingMut = useMutation({
    mutationFn: () => ossdApi.createCommitteeMeeting(meetingForm),
    onSuccess: () => {
      toast.success('समन्वय समिति बैठक अभिलेख सुरक्षित भयो!');
      setMeetingForm((prev) => ({ ...prev, agenda: '', decisions: '' }));
      queryClient.invalidateQueries({ queryKey: ['ossd-committee'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'सुरक्षित गर्न सकिएन।'),
  });

  const saveOnboardingMut = useMutation({
    mutationFn: () => ossdApi.saveOnboardingForm(onboardingForm),
    onSuccess: () => {
      toast.success('अनुसूची-५ फाराम विवरण सुरक्षित भयो!');
      queryClient.invalidateQueries({ queryKey: ['ossd-onboarding'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'सुरक्षित गर्न सकिएन।'),
  });

  const addMaintMut = useMutation({
    mutationFn: () => ossdApi.createMaintenanceNotice(maintForm),
    onSuccess: () => {
      toast.success('मर्मत सम्भार पूर्व-सूचना प्रकाशित भयो!');
      setMaintForm((prev) => ({ ...prev, message: '', scheduledWindow: '' }));
      queryClient.invalidateQueries({ queryKey: ['ossd-maintenance-active'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'प्रकाशित गर्न सकिएन।'),
  });

  const deactivateMaintMut = useMutation({
    mutationFn: (id: string) => ossdApi.deactivateMaintenanceNotice(id),
    onSuccess: () => {
      toast.success('मर्मत सूचना बन्द गरियो।');
      queryClient.invalidateQueries({ queryKey: ['ossd-maintenance-active'] });
    },
  });

  const printSchedule5Form = () => {
    if (!onboardingForm) return;
    const f = onboardingForm;
    const chk = (v: boolean) => (v ? '[✓]' : '[  ]');
    const w = window.open('', '_blank', 'width=820,height=780');
    if (!w) return;
    w.document.write(`
      <html><head><title>अनुसूची-५: प्रणाली पहुँच माग फाराम</title>
      <style>
        body { font-family: sans-serif; padding: 28px 34px; color: #0f172a; line-height: 1.75; font-size: 13.5px; }
        h2, h3 { text-align: center; margin: 4px 0; }
        .sec { margin-top: 14px; border-top: 1px solid #cbd5e1; padding-top: 8px; }
      </style></head><body>
        <h3>अनुसूची-५ (दफा ३ को उपदफा (३) सँग सम्बन्धित)</h3>
        <h2>एकद्वार सेवाकेन्द्र सञ्चालन तथा प्रणालीमा पहुँच माग गर्न पेस गर्नुपर्ने फाराम</h2>
        <div class="sec">
          <div><b>स्थानीय तहको नाम:</b> ${escapeHtml(f.localLevelName || '....................')} &nbsp;|&nbsp; <b>जिल्ला:</b> ${escapeHtml(f.district || '..............')} &nbsp;|&nbsp; <b>प्रदेश:</b> ${escapeHtml(f.province || '..............')}</div>
          <div><b>एकद्वार सेवाकेन्द्र रहने स्थान:</b> ${chk(f.centerLocationType === 'ward')} वडा कार्यालय ${f.wardNo ? `(वडा नं. ${escapeHtml(f.wardNo)})` : ''} &nbsp; ${chk(f.centerLocationType === 'palika')} कार्यपालिकाको कार्यालय &nbsp; ${chk(f.centerLocationType === 'other')} अन्य</div>
        </div>
        <div class="sec">
          <b>अत्यावश्यक पूर्व-तयारी:</b><br/>
          ${chk(f.hasRegularInternet)} नियमित इन्टरनेट &nbsp;&nbsp;
          ${chk(f.hasPowerBackup)} नियमित विद्युत वा ब्याकअप &nbsp;&nbsp;
          ${chk(f.hasBasicComputers)} आधारभूत कम्प्युटर उपकरण<br/>
          ${chk(f.hasExecutiveDecision)} स्थापना तथा दिगो सञ्चालनको लागि कार्यपालिकाको निर्णय (संलग्न)
        </div>
        <div class="sec">
          <b>एकद्वार सेवा प्रमुख / सम्पर्क व्यक्तिको विवरण:</b><br/>
          नाम: ${escapeHtml(f.chiefName || '................')} | पद: ${escapeHtml(f.chiefDesignation || '................')} | सम्पर्क नं.: ${escapeHtml(f.chiefPhone || '................')} | ईमेल: ${escapeHtml(f.chiefEmail || '................')}
        </div>
        <div class="sec">
          <b>सेवा प्रवाह प्रणाली एडमिनको विवरण:</b><br/>
          नाम: ${escapeHtml(f.adminName || '................')} | पद: ${escapeHtml(f.adminDesignation || '................')} | सम्पर्क नं.: ${escapeHtml(f.adminPhone || '................')} | ईमेल: ${escapeHtml(f.adminEmail || '................')}
        </div>
        <div class="sec">
          <b>लागत साझेदारी आवश्यक:</b> ${chk(f.costSharingRequired)} भएको (${toNp(f.localCostSharePct)}%) &nbsp; ${chk(!f.costSharingRequired)} नभएको<br/>
          <b>वार्षिक बजेट व्यवस्था:</b> ${chk(f.budgetAllocatedStatus === 'allocated')} भएको &nbsp; ${chk(f.budgetAllocatedStatus === 'committed')} हुने प्रतिबद्धता<br/>
          <b>लेखा परीक्षण:</b> ${chk(f.auditStatus === 'done')} भएको &nbsp; ${chk(f.auditStatus === 'committed')} हुने प्रतिबद्धता<br/>
          <b>प्रणाली सञ्चालन तालिम:</b> ${chk(f.trainingStatus === 'received')} प्राप्त भएको &nbsp; ${chk(f.trainingStatus === 'planned')} योजनामा रहेको
        </div>
        <div class="sec" style="margin-top:26px;">
          <b>प्रमाणित गर्ने (प्रमुख प्रशासकीय अधिकृत):</b><br/>
          नाम: ${escapeHtml(f.certifyingCaoName || '........................')} &nbsp;&nbsp;&nbsp; सम्पर्क: ${escapeHtml(f.certifyingCaoContact || '....................')}<br/><br/>
          हस्ताक्षर: ________________________ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; [ कार्यालयको छाप ]
        </div>
        <p style="font-size:11.5px;color:#475569;margin-top:20px;">नोट: उपरोक्त विवरण भरी प्रमाणित फाराम अनलाइन (https://ossd.sthaniya.gov.np/request) मार्फत उपलब्ध गराउनुपर्ने।</p>
        <script>window.print();</script>
      </body></html>
    `);
    w.document.close();
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      {/* Sub-navigation */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {[
          { id: 'roster', label: 'आलोपालो कार्यतालिका (दफा १०(३))', icon: <CalendarClock size={15} /> },
          { id: 'committee', label: 'समन्वय समिति बैठक (दफा १३)', icon: <Users size={15} /> },
          { id: 'onboarding', label: 'प्रणाली पहुँच माग फाराम (अनुसूची-५)', icon: <ClipboardList size={15} /> },
          { id: 'maintenance', label: 'मर्मत पूर्व-सूचना (दफा ९(२))', icon: <Wrench size={15} /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as any)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.5rem 0.9rem',
              borderRadius: '9px',
              border: subTab === t.id ? '2px solid #0f4c81' : '1px solid #cbd5e1',
              background: subTab === t.id ? '#eff6ff' : '#fff',
              color: subTab === t.id ? '#0f4c81' : '#334155',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* 1. Shift / Rotation Roster */}
      {subTab === 'roster' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', color: '#0f4c81', fontWeight: 800, fontSize: '0.98rem' }}>
              कर्मचारी आलोपालो कार्यतालिका थप्नुहोस् (दफा १०(३) र अनुसूची-२)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.65rem' }}>
              <input
                placeholder="कर्मचारीको नाम *"
                value={rosterForm.staffName}
                onChange={(e) => setRosterForm({ ...rosterForm, staffName: e.target.value })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <input
                placeholder="पद (जस्तै: नायब सुब्बा)"
                value={rosterForm.designation}
                onChange={(e) => setRosterForm({ ...rosterForm, designation: e.target.value })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <select
                value={rosterForm.ossdRole}
                onChange={(e) => setRosterForm({ ...rosterForm, ossdRole: e.target.value })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              >
                {(rosterData?.roles || []).map((r) => (
                  <option key={r.code} value={r.code}>{r.labelNp}</option>
                ))}
              </select>
              <select
                value={rosterForm.deskCode}
                onChange={(e) => setRosterForm({ ...rosterForm, deskCode: e.target.value })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              >
                <option value="help_desk">काउन्टर १: सहायता डेस्क</option>
                <option value="darta_chalani">काउन्टर २: दर्ता/चलानी डेस्क</option>
                <option value="subject_branch">काउन्टर ३: विषयगत शाखा</option>
                <option value="revenue_desk">काउन्टर ४: राजस्व डेस्क</option>
                <option value="delivery_desk">काउन्टर ५: सेवा वितरण डेस्क</option>
              </select>
              <input
                placeholder="आलोपालो सिफ्ट / समय"
                value={rosterForm.shiftLabel}
                onChange={(e) => setRosterForm({ ...rosterForm, shiftLabel: e.target.value })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <input
                placeholder="वैकल्पिक (Backup) कर्मचारी"
                value={rosterForm.backupStaffName}
                onChange={(e) => setRosterForm({ ...rosterForm, backupStaffName: e.target.value })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem' }}>
                <input
                  type="checkbox"
                  checked={rosterForm.isTrained}
                  onChange={(e) => setRosterForm({ ...rosterForm, isTrained: e.target.checked })}
                />
                तालिम प्राप्त (दफा १०(४))
              </label>
              <button
                disabled={!rosterForm.staffName.trim() || addRosterMut.isPending}
                onClick={() => addRosterMut.mutate()}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', padding: '0.5rem 0.9rem', borderRadius: '8px', border: 'none', background: '#0f4c81', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                <Plus size={15} /> थप्नुहोस्
              </button>
            </div>
          </div>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                  <th style={{ padding: '0.75rem' }}>कर्मचारी / पद</th>
                  <th style={{ padding: '0.75rem' }}>OSSD भूमिका (अनुसूची-२)</th>
                  <th style={{ padding: '0.75rem' }}>सिफ्ट / आलोपालो समय</th>
                  <th style={{ padding: '0.75rem' }}>वैकल्पिक कर्मचारी</th>
                  <th style={{ padding: '0.75rem' }}>तालिम</th>
                  <th style={{ padding: '0.75rem', textAlign: 'right' }}>कार्य</th>
                </tr>
              </thead>
              <tbody>
                {(rosterData?.items || []).length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: '1.75rem', textAlign: 'center', color: '#64748b' }}>हाल कार्यतालिका खाली छ।</td></tr>
                ) : (
                  (rosterData?.items || []).map((item) => (
                    <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.75rem', fontWeight: 700 }}>
                        {item.staffName}
                        {item.designation && <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 500 }}>{item.designation}</div>}
                      </td>
                      <td style={{ padding: '0.75rem' }}>{item.ossdRoleLabelNp}</td>
                      <td style={{ padding: '0.75rem' }}>{item.shiftLabel}</td>
                      <td style={{ padding: '0.75rem' }}>{item.backupStaffName || '—'}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <span style={{ color: item.isTrained ? '#15803d' : '#b45309', fontWeight: 700 }}>
                          {item.isTrained ? 'तालिम प्राप्त' : 'बाँकी'}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                        <button
                          onClick={() => delRosterMut.mutate(item.id)}
                          style={{ padding: '0.3rem 0.5rem', borderRadius: '6px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Coordination Committee Meetings (दफा १३) */}
      {subTab === 'committee' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.25rem', color: '#0f4c81', fontWeight: 800, fontSize: '0.98rem' }}>
              समन्वय समिति बैठक अभिलेख (दफा १३ — वर्णानुक्रम अनुसार पालोपालो वडा अध्यक्ष)
            </h3>
            <p style={{ margin: '0 0 0.85rem', fontSize: '0.8rem', color: '#64748b' }}>
              संयोजक: प्रमुख/अध्यक्ष | सदस्य: उपप्रमुख, प्रमुख प्रशासकीय अधिकृत, पालोपालो वडा अध्यक्ष (वडा नं. {toNp(committeeData?.nextSuggestedWardRotation ?? 1)} पालो), महिला कार्यपालिका सदस्य, प्रणाली एडमिन | सदस्य सचिव: प्रशासन शाखा प्रमुख
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.65rem' }}>
              <input
                placeholder="बैठक मिति (बि.सं.) *"
                value={meetingForm.meetingDateBs}
                onChange={(e) => setMeetingForm({ ...meetingForm, meetingDateBs: e.target.value })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <input
                type="number"
                min={1}
                placeholder="पालो वडा नं."
                value={meetingForm.rotatingWardChairWard}
                onChange={(e) => setMeetingForm({ ...meetingForm, rotatingWardChairWard: Number(e.target.value) })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <input
                placeholder="सहभागी वडा अध्यक्षको नाम"
                value={meetingForm.rotatingWardChairName}
                onChange={(e) => setMeetingForm({ ...meetingForm, rotatingWardChairName: e.target.value })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <input
                placeholder="महिला कार्यपालिका सदस्य"
                value={meetingForm.femaleExecutiveMember}
                onChange={(e) => setMeetingForm({ ...meetingForm, femaleExecutiveMember: e.target.value })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <input
                placeholder="पहिचान गरिएका सुधार संख्या"
                type="number"
                value={meetingForm.improvementsIdentified}
                onChange={(e) => setMeetingForm({ ...meetingForm, improvementsIdentified: Number(e.target.value) })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <input
                placeholder="कार्यान्वयन भएका सुधार संख्या"
                type="number"
                value={meetingForm.improvementsImplemented}
                onChange={(e) => setMeetingForm({ ...meetingForm, improvementsImplemented: Number(e.target.value) })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginTop: '0.65rem' }}>
              <textarea
                rows={2}
                placeholder="बैठकका एजेन्डाहरू"
                value={meetingForm.agenda}
                onChange={(e) => setMeetingForm({ ...meetingForm, agenda: e.target.value })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <textarea
                rows={2}
                placeholder="मुख्य निर्णयहरू"
                value={meetingForm.decisions}
                onChange={(e) => setMeetingForm({ ...meetingForm, decisions: e.target.value })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
            </div>
            <div style={{ marginTop: '0.75rem', textAlign: 'right' }}>
              <button
                disabled={addMeetingMut.isPending}
                onClick={() => addMeetingMut.mutate()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: '#0f4c81', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                <Plus size={15} /> बैठक अभिलेख सुरक्षित गर्नुहोस्
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '0.7rem' }}>
            {(committeeData?.items || []).map((m) => (
              <div key={m.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ fontWeight: 800, color: '#0f4c81' }}>
                    बैठक नं. {toNp(m.meetingNo)} • मिति: {m.meetingDateBs} (आ.व. {m.fiscalYear})
                  </div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, background: '#eff6ff', color: '#0f4c81', padding: '0.18rem 0.6rem', borderRadius: '999px' }}>
                    पालो वडा अध्यक्ष: वडा नं. {toNp(m.rotatingWardChairWard)} {m.rotatingWardChairName ? `(${m.rotatingWardChairName})` : ''}
                  </span>
                </div>
                {m.decisions && <div style={{ marginTop: '0.45rem', fontSize: '0.86rem', color: '#334155' }}><b>निर्णय:</b> {m.decisions}</div>}
                <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: '#64748b' }}>
                  सुधार कार्यान्वयन: {toNp(m.improvementsImplemented)} / {toNp(m.improvementsIdentified)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Schedule-5 Onboarding & System Access Form */}
      {subTab === 'onboarding' && onboardingForm && (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <h3 style={{ margin: 0, color: '#0f4c81', fontWeight: 800 }}>
                अनुसूची-५: एकद्वार सेवाकेन्द्र सञ्चालन तथा प्रणालीमा पहुँच माग फाराम (दफा ३(३))
              </h3>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                प्रमाणित गरी मन्त्रालयको पोर्टल (ossd.sthaniya.gov.np/request) मा पेस गर्ने ढाँचा
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => saveOnboardingMut.mutate()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 0.95rem', borderRadius: '8px', border: 'none', background: '#0f4c81', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                <Save size={15} /> सुरक्षित
              </button>
              <button
                onClick={printSchedule5Form}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 0.95rem', borderRadius: '8px', border: 'none', background: '#16a34a', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                <Printer size={15} /> अनुसूची-५ फाराम प्रिन्ट
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
            <input placeholder="स्थानीय तहको नाम" value={onboardingForm.localLevelName || ''} onChange={(e) => setOnboardingForm({ ...onboardingForm, localLevelName: e.target.value })} style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            <input placeholder="जिल्ला" value={onboardingForm.district || ''} onChange={(e) => setOnboardingForm({ ...onboardingForm, district: e.target.value })} style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            <input placeholder="प्रदेश" value={onboardingForm.province || ''} onChange={(e) => setOnboardingForm({ ...onboardingForm, province: e.target.value })} style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            <input placeholder="एकद्वार सेवा प्रमुखको नाम" value={onboardingForm.chiefName || ''} onChange={(e) => setOnboardingForm({ ...onboardingForm, chiefName: e.target.value })} style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            <input placeholder="प्रणाली एडमिनको नाम (IT Officer)" value={onboardingForm.adminName || ''} onChange={(e) => setOnboardingForm({ ...onboardingForm, adminName: e.target.value })} style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            <input placeholder="प्रमाणित गर्ने CAO को नाम" value={onboardingForm.certifyingCaoName || ''} onChange={(e) => setOnboardingForm({ ...onboardingForm, certifyingCaoName: e.target.value })} style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.1rem', marginTop: '1rem', padding: '0.85rem', background: '#f8fafc', borderRadius: '10px' }}>
            {[
              ['hasRegularInternet', 'नियमित इन्टरनेट'],
              ['hasPowerBackup', 'नियमित विद्युत / ब्याकअप'],
              ['hasBasicComputers', 'आधारभूत कम्प्युटर उपकरण'],
              ['hasExecutiveDecision', 'कार्यपालिकाको निर्णय संलग्न'],
              ['costSharingRequired', 'लागत साझेदारी आवश्यक'],
            ].map(([k, lbl]) => (
              <label key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={Boolean(onboardingForm[k])}
                  onChange={(e) => setOnboardingForm({ ...onboardingForm, [k]: e.target.checked })}
                />
                {lbl}
              </label>
            ))}
          </div>
        </div>
      )}

      {/* 4. Planned Maintenance Notice (दफा ९(२)) */}
      {subTab === 'maintenance' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', color: '#b45309', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <AlertTriangle size={18} /> प्रणाली मर्मत सम्भार पूर्व-सूचना प्रकाशित गर्नुहोस् (दफा ९(२))
            </h3>
            <div style={{ display: 'grid', gap: '0.65rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                <input
                  placeholder="सूचनाको शीर्षक *"
                  value={maintForm.title}
                  onChange={(e) => setMaintForm({ ...maintForm, title: e.target.value })}
                  style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <input
                  placeholder="मर्मत समय अवधि (जस्तै: शुक्रबार दिउँसो ३:००–४:००)"
                  value={maintForm.scheduledWindow}
                  onChange={(e) => setMaintForm({ ...maintForm, scheduledWindow: e.target.value })}
                  style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <textarea
                rows={2}
                placeholder="सेवाग्राही र कर्मचारीका लागि पूर्व-सूचना सन्देश *"
                value={maintForm.message}
                onChange={(e) => setMaintForm({ ...maintForm, message: e.target.value })}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <div style={{ textAlign: 'right' }}>
                <button
                  disabled={!maintForm.message.trim() || addMaintMut.isPending}
                  onClick={() => addMaintMut.mutate()}
                  style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: '#d97706', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  पूर्व-सूचना प्रकाशित गर्नुहोस्
                </button>
              </div>
            </div>
          </div>

          {activeMaint.length > 0 && (
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {activeMaint.map((n) => (
                <div
                  key={n.id}
                  style={{
                    background: '#fffbeb',
                    border: '1px solid #fcd34d',
                    borderRadius: '12px',
                    padding: '0.9rem 1.1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, color: '#92400e' }}>
                      {n.title} {n.scheduledWindow ? `(${n.scheduledWindow})` : ''}
                    </div>
                    <div style={{ fontSize: '0.86rem', color: '#78350f', marginTop: '0.2rem' }}>{n.message}</div>
                    <div style={{ fontSize: '0.76rem', color: '#a16207', marginTop: '0.2rem' }}>{n.paperFallbackNote}</div>
                  </div>
                  <button
                    onClick={() => deactivateMaintMut.mutate(n.id)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.4rem 0.8rem', borderRadius: '8px', border: 'none', background: '#16a34a', color: '#fff', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                  >
                    <CheckCircle2 size={14} /> मर्मत सम्पन्न (सूचना हटाउनुहोस्)
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

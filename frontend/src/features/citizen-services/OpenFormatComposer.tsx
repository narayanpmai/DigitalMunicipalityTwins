import React, { useMemo, useState } from 'react';
import { Printer, Save, FileCheck2, CheckCircle2, AlertTriangle, FileEdit } from 'lucide-react';
import { citizenServicesApi } from '../../api/citizenServices';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { useTenant } from '../../context/TenantContext';
import { getNepalTodayBs, toNepaliDigits } from '../../utils/nepaliCalendar';
import { OfficialSifarishLetterhead } from './OfficialSifarishLetterhead';
import { SIFARISH_TEMPLATES, SifarishTemplate } from './sifarishTemplates';

interface Props {
  onSaved?: (applicationNo: string) => void;
  onFullScreenPreview: (template: SifarishTemplate, applicantData: any) => void;
}

const RECIPIENT_PRESETS = [
  { label: 'जो जससँग सम्बन्ध छ', value: 'श्री जो जससँग सम्बन्ध छ।' },
  { label: 'जिल्ला प्रशासन कार्यालय', value: 'श्री जिल्ला प्रशासन कार्यालय,' },
  { label: 'मालपोत कार्यालय', value: 'श्री मालपोत कार्यालय,' },
  { label: 'बैंक / वित्तीय संस्था', value: 'श्री प्रबन्धक ज्यू,' },
  { label: 'नेपाल विद्युत / खानेपानी', value: 'श्री कार्यालय प्रमुख ज्यू,' },
];

export const OpenFormatComposer: React.FC<Props> = ({ onSaved, onFullScreenPreview }) => {
  const { settings } = useTenant();
  const { activeFiscalYear } = useFiscalYear();

  const wardCount = useMemo(() => {
    const n = Number((settings as any)?.ward_count || (settings as any)?.total_wards || 0);
    return Number.isFinite(n) && n > 0 ? Math.min(35, n) : 10;
  }, [settings]);

  const openTemplate = useMemo(
    () => SIFARISH_TEMPLATES.find((t) => t.id === 'sif_open_format') || SIFARISH_TEMPLATES[0],
    []
  );

  const [headerLevel, setHeaderLevel] = useState<'palika' | 'ward'>('ward');
  const [wardNumber, setWardNumber] = useState<string>('1');
  const [fiscalYear, setFiscalYear] = useState<string>(
    activeFiscalYear || (settings as any)?.active_fiscal_year || '२०८२/०८३'
  );
  const [dispatchNo, setDispatchNo] = useState<string>('');
  const [issueDateBs, setIssueDateBs] = useState<string>(
    toNepaliDigits(getNepalTodayBs().replace(/-/g, '/'))
  );
  const [applicantName, setApplicantName] = useState<string>('');
  const [applicantPhone, setApplicantPhone] = useState<string>('');
  const [customRecipient, setCustomRecipient] = useState<string>('श्री जो जससँग सम्बन्ध छ।');
  const [customSubject, setCustomSubject] = useState<string>('सिफारिस / प्रमाणित सम्बन्धमा।');
  const [customLegalReference, setCustomLegalReference] = useState<string>('');
  const [customBody, setCustomBody] = useState<string>(
    'प्रस्तुत विषयमा यस कार्यालयको अभिलेख तथा पेश हुन आएका प्रमाण कागजातहरू रुजु गर्दा व्यहोरा मनासिब देखिएकोले नियमानुसार आवश्यक कारबाही / सहयोगका लागि सिफारिस साथ सादर अनुरोध गरिन्छ।'
  );
  const [signatoryName, setSignatoryName] = useState<string>('');
  const [signatoryPost, setSignatoryPost] = useState<string>('');
  const [feeNpr, setFeeNpr] = useState<number>(0);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [savedAppNo, setSavedAppNo] = useState<string>('');

  const composedApplicantData = useMemo(
    () => ({
      applicantName: applicantName.trim() || '[निवेदक / सम्बन्धित व्यक्ति]',
      applicantPhone: applicantPhone.trim(),
      wardNumber: headerLevel === 'palika' ? '' : wardNumber,
      applicationNo: savedAppNo || 'OPEN-DRAFT',
      dispatchNo: dispatchNo.trim(),
      processedBy: signatoryName.trim() || undefined,
      purpose: customSubject,
      formData: {
        formatId: 'sif_open_format',
        headerLevel,
        fiscalYear,
        issueDateBs,
        customRecipient,
        customSubject,
        customLegalReference,
        hideLegalRef: !customLegalReference.trim(),
        customBody,
        signatoryName: signatoryName.trim() || undefined,
        signatoryPost: signatoryPost.trim() || undefined,
      },
    }),
    [
      applicantName,
      applicantPhone,
      headerLevel,
      wardNumber,
      savedAppNo,
      dispatchNo,
      signatoryName,
      signatoryPost,
      customSubject,
      fiscalYear,
      issueDateBs,
      customRecipient,
      customLegalReference,
      customBody,
    ]
  );

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customSubject.trim() || !customBody.trim()) {
      setSavedNotice({ type: 'error', text: 'कृपया पत्रको विषय र मुख्य व्यहोरा भर्नुहोस्।' });
      return;
    }
    setSaving(true);
    setSavedNotice(null);
    try {
      const created = await citizenServicesApi.create({
        serviceType: 'open_format',
        applicantName: applicantName.trim() || 'खुल्ला पत्राचार / कार्यालय प्रयोजन',
        applicantPhone: applicantPhone.trim(),
        wardNumber: headerLevel === 'palika' ? 0 : parseInt(wardNumber, 10) || 1,
        purpose: customSubject.trim(),
        dispatchNo: dispatchNo.trim(),
        fee: Number(feeNpr) || 0,
        status: 'approved',
        processedBy: signatoryName.trim() || undefined,
        formData: composedApplicantData.formData,
      });
      setSavedAppNo(created.applicationNo);
      setSavedNotice({
        type: 'success',
        text: `खुल्ला ढाँचा पत्र (${created.applicationNo}) सफलतापूर्वक अभिलेखमा सुरक्षित गरियो!`,
      });
      onSaved?.(created.applicationNo);
    } catch (err: any) {
      setSavedNotice({
        type: 'error',
        text: err?.response?.data?.detail || err?.message || 'अभिलेख सुरक्षित गर्न सकिएन।',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(340px, 460px) 1fr', gap: '1.25rem', alignItems: 'start' }}>
      {/* LEFT PANEL: FREE-FORM COMPOSER */}
      <form
        onSubmit={handleSaveRecord}
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #cbd5e1',
          borderRadius: '14px',
          padding: '1.15rem',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.8rem',
        }}
      >
        <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '0.6rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileEdit size={18} color="#0284c7" /> खुल्ला ढाँचा पत्र सम्पादक (Open Format)
            </h3>
            <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
              Dynamic Letterhead मा सिधै आफू अनुकूल पत्र वा सिफारिस तयार पार्नुहोस्
            </div>
          </div>
        </div>

        {savedNotice && (
          <div
            style={{
              padding: '0.6rem 0.75rem',
              borderRadius: '8px',
              background: savedNotice.type === 'success' ? '#ecfdf5' : '#fef2f2',
              border: `1px solid ${savedNotice.type === 'success' ? '#86efac' : '#fecaca'}`,
              color: savedNotice.type === 'success' ? '#065f46' : '#991b1b',
              fontSize: '0.8rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {savedNotice.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <span>{savedNotice.text}</span>
          </div>
        )}

        {/* Header Level & Ward */}
        <div style={{ display: 'grid', gridTemplateColumns: headerLevel === 'ward' ? '1fr 1fr' : '1fr', gap: '0.6rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, marginBottom: '3px' }}>लेटरहेड स्तर</label>
            <select
              value={headerLevel}
              onChange={(e) => setHeaderLevel(e.target.value as 'palika' | 'ward')}
              style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }}
            >
              <option value="ward">वडा कार्यालय स्तर</option>
              <option value="palika">गाउँ/नगर कार्यपालिका स्तर</option>
            </select>
          </div>
          {headerLevel === 'ward' && (
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, marginBottom: '3px' }}>वडा नं.</label>
              <select
                value={wardNumber}
                onChange={(e) => setWardNumber(e.target.value)}
                style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }}
              >
                {Array.from({ length: wardCount }, (_, i) => String(i + 1)).map((w) => (
                  <option key={w} value={w}>वडा नं. {toNepaliDigits(w)}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Ref / Dispatch / Date */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '3px' }}>पत्र संख्या (आ.व.)</label>
            <input type="text" value={fiscalYear} onChange={(e) => setFiscalYear(e.target.value)} style={{ width: '100%', padding: '0.42rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.8rem' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '3px' }}>चलानी नं.</label>
            <input type="text" placeholder="च.नं." value={dispatchNo} onChange={(e) => setDispatchNo(e.target.value)} style={{ width: '100%', padding: '0.42rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.8rem' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '3px' }}>मिति (वि.सं.)</label>
            <input type="text" value={issueDateBs} onChange={(e) => setIssueDateBs(e.target.value)} style={{ width: '100%', padding: '0.42rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.8rem' }} />
          </div>
        </div>

        {/* Applicant & Phone */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '3px' }}>निवेदक / सम्बन्धित व्यक्ति</label>
            <input type="text" placeholder="निवेदकको नाम" value={applicantName} onChange={(e) => setApplicantName(e.target.value)} style={{ width: '100%', padding: '0.42rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.8rem' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '3px' }}>सम्पर्क नं. / शुल्क (रु.)</label>
            <div style={{ display: 'flex', gap: '4px' }}>
              <input type="text" placeholder="98xxxxxxxx" value={applicantPhone} onChange={(e) => setApplicantPhone(e.target.value)} style={{ flex: 2, padding: '0.42rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.8rem' }} />
              <input type="number" min={0} placeholder="दस्तुर" value={feeNpr} onChange={(e) => setFeeNpr(parseFloat(e.target.value) || 0)} style={{ width: '70px', padding: '0.42rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.8rem' }} />
            </div>
          </div>
        </div>

        {/* Recipient */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
            <label style={{ fontSize: '0.76rem', fontWeight: 800 }}>सम्बोधन (Recipient)</label>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) setCustomRecipient(e.target.value);
              }}
              style={{ fontSize: '0.72rem', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '2px 6px' }}
            >
              <option value="">द्रुत छनोट...</option>
              {RECIPIENT_PRESETS.map((p) => (
                <option key={p.label} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>
          <textarea rows={2} value={customRecipient} onChange={(e) => setCustomRecipient(e.target.value)} style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.82rem' }} />
        </div>

        {/* Subject */}
        <div>
          <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, marginBottom: '3px' }}>विषय (Subject) *</label>
          <input type="text" required value={customSubject} onChange={(e) => setCustomSubject(e.target.value)} style={{ width: '100%', padding: '0.48rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.84rem', fontWeight: 700 }} />
        </div>

        {/* Body */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
            <label style={{ fontSize: '0.76rem', fontWeight: 800 }}>पत्रको मुख्य व्यहोरा (खुल्ला पाठ) *</label>
            <button
              type="button"
              onClick={() =>
                setCustomBody((prev) =>
                  prev + (prev ? '\n\n' : '') + 'उपरोक्त सम्बन्धमा निजको माग तथा संलग्न कागजात प्रमाणित गरी पठाइएको व्यहोरा अनुरोध छ।'
                )
              }
              style={{ fontSize: '0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#f8fafc', padding: '2px 7px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
            >
              <FileCheck2 size={11} /> अनुच्छेद थप्नुहोस्
            </button>
          </div>
          <textarea
            rows={7}
            required
            value={customBody}
            onChange={(e) => setCustomBody(e.target.value)}
            placeholder="यहाँ पूरा पत्र वा सिफारिसको व्यहोरा लेख्नुहोस्..."
            style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.84rem', lineHeight: 1.65 }}
          />
        </div>

        {/* Optional legal ref + Signatory */}
        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '3px' }}>कानुनी आधार (वैकल्पिक — खाली भएमा नदेखाउने)</label>
          <input type="text" placeholder="जस्तै: स्थानीय सरकार सञ्चालन ऐन २०७४ बमोजिम" value={customLegalReference} onChange={(e) => setCustomLegalReference(e.target.value)} style={{ width: '100%', padding: '0.42rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.8rem' }} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '3px' }}>हस्ताक्षरकर्ताको नाम</label>
            <input type="text" placeholder="अधिकृत / वडा अध्यक्षको नाम" value={signatoryName} onChange={(e) => setSignatoryName(e.target.value)} style={{ width: '100%', padding: '0.42rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.8rem' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '3px' }}>पद / शाखा</label>
            <input type="text" placeholder="जस्तै: प्रमुख प्रशासकीय अधिकृत" value={signatoryPost} onChange={(e) => setSignatoryPost(e.target.value)} style={{ width: '100%', padding: '0.42rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.8rem' }} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.55rem', marginTop: '0.35rem' }}>
          <button
            type="submit"
            disabled={saving}
            style={{ flex: 1, padding: '0.58rem 0.9rem', borderRadius: '9px', border: 'none', background: '#059669', color: '#fff', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
          >
            <Save size={15} /> {saving ? 'सुरक्षित हुँदै...' : 'अभिलेखमा सुरक्षित गर्नुहोस्'}
          </button>
          <button
            type="button"
            onClick={() => onFullScreenPreview(openTemplate, composedApplicantData)}
            style={{ padding: '0.58rem 0.95rem', borderRadius: '9px', border: 'none', background: '#1e40af', color: '#fff', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Printer size={15} /> प्रिन्ट दृश्य
          </button>
        </div>
      </form>

      {/* RIGHT PANEL: LIVE DYNAMIC LETTERHEAD PREVIEW */}
      <div style={{ backgroundColor: '#f1f5f9', borderRadius: '14px', padding: '0.75rem', border: '1px solid #cbd5e1', overflowX: 'auto' }}>
        <OfficialSifarishLetterhead
          template={openTemplate}
          applicantData={composedApplicantData}
          isOfficialIssued={true}
          embedded={false}
        />
      </div>
    </div>
  );
};

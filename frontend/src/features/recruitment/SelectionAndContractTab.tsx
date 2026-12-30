import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  CheckCircle2,
  FileSignature,
  Megaphone,
  Printer,
  RefreshCw,
  Save,
  BadgeCheck,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
  ArrowUpCircle,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../../api/client';
import { useTenant } from '../../context/TenantContext';
import { useOfficialBranches } from '../../hooks/useOfficialBranches';
import { getNepalTodayBs } from '../../utils/nepaliCalendar';
import { usePrompt } from '../../components/common/ConfirmDialog';
import {
  CentralDocumentSheet,
  CentralPrintPreviewModal,
} from '../../components/common/CentralLetterhead';

export interface OfficialLetterheadProps {
  palikaName: string;
  palikaNameEn?: string;
  localGovType?: string;
  officeTitle?: string;
  location?: string;
  provinceCountry?: string;
  establishedYear?: string;
  activeFiscalYear: string;
  slogan?: string;
  website?: string;
  email?: string;
  phone?: string;
  logoUrl?: string;
  emblemUrl?: string;
  dateBs?: string;
  dateAd?: string;
}

const NEP_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNep = (val: string | number | null | undefined): string =>
  String(val ?? '').replace(/\d/g, (d) => NEP_DIGITS[Number(d)]);

const DEFAULT_CONTRACT_CLAUSES = [
  'द्वितीय पक्षले प्रथम पक्षले तोकेको शाखा / कार्यालय तथा कार्यक्षेत्रमा रही नेपाल सरकार र स्थानीय तहको प्रचलित कानुन, आचारसंहिता र पदको कार्यविवरण (TOR) बमोजिम इमान्दारितापूर्वक कामकाज गर्नुपर्नेछ।',
  'द्वितीय पक्षलाई प्रचलित नेपाल सरकार / पालिकाको स्वीकृत स्केल बमोजिम मासिक पारिश्रमिक तथा नियमानुसारको चाडपर्व खर्च र बिदा सुविधा उपलब्ध गराइनेछ।',
  'यो सेवा करार म्याद समाप्त भएपछि स्वतः अन्त्य हुनेछ। कार्यसम्पादन सन्तोषजनक भएमा र पालिकालाई आवश्यकता परेमा दुवै पक्षको सहमतिमा प्रचलित कानुन बमोजिम म्याद थप गर्न सकिनेछ।',
  'द्वितीय पक्षले कार्यसम्पादनमा लापरवाही गरेमा, आचरण विपरीत कार्य गरेमा वा लगातार ७ दिनभन्दा बढी बिना सूचना अनुपस्थित रहेमा प्रथम पक्षले जुनसुकै बखत करार भङ्ग गर्न सक्नेछ।',
  'द्वितीय पक्षले करार सेवा छोड्न चाहेमा कम्तीमा १५ दिनअगावै लिखित सूचना दिनुपर्नेछ र जिम्मामा रहेका सम्पूर्ण सरकारी कागजात, जिन्सी तथा अभिलेख बरबुझारथ गर्नुपर्नेछ।',
  'करार अवधि समाप्त भएपछि वा करार भङ्ग भएपछि द्वितीय पक्षले स्थायी दरबन्दी वा थप सेवा सुविधाको कुनै दाबी गर्न पाउने छैन।',
];

const DEFAULT_COMMITTEE_MEMBERS = [
  { role: 'संयोजक', name: '', designation: 'प्रमुख प्रशासकीय अधिकृत' },
  { role: 'सदस्य', name: '', designation: 'सम्बन्धित विषयगत शाखा प्रमुख' },
  { role: 'सदस्य-सचिव', name: '', designation: 'प्रशासन शाखा प्रमुख' },
];

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.46rem 0.65rem',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  fontSize: '0.82rem',
  color: '#0F172A',
  backgroundColor: '#FFFFFF',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  fontWeight: 700,
  color: '#1E293B',
  display: 'block',
  marginBottom: '0.25rem',
};

/* ──────────────────────────────────────────────────────────────────────────
 * REUSABLE MODAL 1: REMOVE / UNDO HRMS ONBOARDING
 * ────────────────────────────────────────────────────────────────────────── */
interface RemoveFromHrmsModalProps {
  application: any | null;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

export const RemoveFromHrmsModal: React.FC<RemoveFromHrmsModalProps> = ({
  application,
  onClose,
  onSuccess,
}) => {
  const queryClient = useQueryClient();
  const [deleteEmployeeRecord, setDeleteEmployeeRecord] = useState(true);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (application) {
      setDeleteEmployeeRecord(true);
      setReason('');
      setError('');
    }
  }, [application]);

  const removeMut = useMutation({
    mutationFn: () =>
      api.post(`/recruitment/applications/${application.id}/remove-from-hrms`, {
        deleteEmployeeRecord,
        reason,
      }),
    onSuccess: (res: any) => {
      const data = res?.data || res;
      queryClient.invalidateQueries({ queryKey: ['recruitment-applications'] });
      queryClient.invalidateQueries({ queryKey: ['recruitment-selection'] });
      queryClient.invalidateQueries({ queryKey: ['recruitment-audit'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      onSuccess(data?.message || 'HRMS पदस्थापन सफलतापूर्वक हटाइयो।');
      onClose();
    },
    onError: (err: any) => {
      setError(err?.response?.data?.detail || err?.message || 'HRMS बाट हटाउन सकिएन।');
    },
  });

  if (!application) return null;
  const empId = application.onboardedEmployeeId || application.onboarded_employee_id;
  const fullName = application.fullNameNp || application.full_name_np;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1450,
        padding: '1rem',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          width: '100%',
          maxWidth: '500px',
          padding: '1.35rem',
          borderTop: '4px solid #DC2626',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#991B1B', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <UserMinus size={18} /> HRMS पदस्थापन हटाउनुहोस् (Undo Add)
          </h3>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '10px', padding: '0.8rem', fontSize: '0.82rem', color: '#7F1D1D', lineHeight: 1.5 }}>
          <div><strong>उम्मेदवार:</strong> {fullName}</div>
          <div><strong>पद / विज्ञापन:</strong> {application.postTitle || application.post_title} ({application.vacancyNo || application.vacancy_no})</div>
          <div><strong>हालको कर्मचारी संकेत नं.:</strong> <code style={{ fontWeight: 800 }}>{empId}</code></div>
        </div>

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={deleteEmployeeRecord}
            onChange={(e) => setDeleteEmployeeRecord(e.target.checked)}
            style={{ marginTop: '3px' }}
          />
          <span>
            कर्मचारी अभिलेख (HRMS) बाट पनि यो रेकर्ड (<code>{empId}</code>) पूर्ण रूपमा हटाउनुहोस्
            <div style={{ fontSize: '0.72rem', fontWeight: 500, color: '#64748B' }}>
              (टिक नलगाउँदा कर्मचारी अभिलेखमा “सेवा समाप्त / निष्क्रिय” मात्र देखिनेछ र दरखास्तबाट HRMS लिङ्क हट्नेछ।)
            </div>
          </span>
        </label>

        <div>
          <label style={labelStyle}>हटाउनुको कारण (अडिट लगका लागि)</label>
          <input
            type="text"
            placeholder="उदा: गल्तीले Add भएको / म्यादभित्र करार गर्न नआएको / वैकल्पिक सिफारिस गर्नुपर्ने"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={inputStyle}
          />
        </div>

        {error && (
          <div style={{ fontSize: '0.8rem', color: '#B91C1C', fontWeight: 700 }}>{error}</div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.4rem', borderTop: '1px solid #F1F5F9' }}>
          <button
            type="button"
            onClick={onClose}
            style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
          >
            रद्द
          </button>
          <button
            type="button"
            disabled={removeMut.isPending}
            onClick={() => removeMut.mutate()}
            style={{ padding: '0.5rem 1.15rem', borderRadius: '8px', border: 'none', backgroundColor: '#DC2626', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <UserMinus size={15} /> {removeMut.isPending ? 'हटाउँदैछ...' : 'HRMS बाट हटाउनुहोस्'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ──────────────────────────────────────────────────────────────────────────
 * REUSABLE MODAL 2: SERVICE CONTRACT AGREEMENT (सेवा करार सम्झौता पत्र)
 * ────────────────────────────────────────────────────────────────────────── */
interface ServiceContractModalProps {
  application: any | null;
  fiscalYear: string;
  letterhead: OfficialLetterheadProps;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export const ServiceContractModal: React.FC<ServiceContractModalProps> = ({
  application,
  fiscalYear,
  letterhead,
  onClose,
  onSaved,
}) => {
  const queryClient = useQueryClient();
  const { settings } = useTenant();
  const { defaultBranchName, withCurrentOption } = useOfficialBranches();

  const palikaName = letterhead.palikaName || settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const todayBs = letterhead.dateBs || getNepalTodayBs();
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  const [form, setForm] = useState({
    contractNo: '',
    contractStartDateBs: todayBs,
    contractEndDateBs: '',
    contractSalaryNpr: 34730,
    contractDepartment: '',
    contractSignedDateBs: todayBs,
    caoName: '',
    caoTitle: 'प्रमुख प्रशासकीय अधिकृत',
    witness1Name: '',
    witness2Name: '',
    customClausesText: DEFAULT_CONTRACT_CLAUSES.join('\n'),
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!application) return;
    let parsedTerms: any = {};
    const rawTerms = application.contractTermsJson || application.contract_terms_json;
    if (rawTerms) {
      try {
        parsedTerms = typeof rawTerms === 'string' ? JSON.parse(rawTerms) : rawTerms;
      } catch {
        parsedTerms = {};
      }
    }
    const appNo = application.applicationNo || application.application_no || '001';
    setForm({
      contractNo: application.contractNo || application.contract_no || `SC-${fiscalYear}-${appNo}`,
      contractStartDateBs: application.contractStartDateBs || application.contract_start_date_bs || todayBs,
      contractEndDateBs: application.contractEndDateBs || application.contract_end_date_bs || '२०८४-०३-३१',
      contractSalaryNpr: Number(application.contractSalaryNpr || application.contract_salary_npr || 34730),
      contractDepartment: application.contractDepartment || application.contract_department || defaultBranchName,
      contractSignedDateBs: application.contractSignedDateBs || application.contract_signed_date_bs || todayBs,
      caoName: parsedTerms.caoName || '',
      caoTitle: parsedTerms.caoTitle || 'प्रमुख प्रशासकीय अधिकृत',
      witness1Name: parsedTerms.witness1Name || '',
      witness2Name: parsedTerms.witness2Name || '',
      customClausesText:
        Array.isArray(parsedTerms.clauses) && parsedTerms.clauses.length > 0
          ? parsedTerms.clauses.join('\n')
          : DEFAULT_CONTRACT_CLAUSES.join('\n'),
    });
    setError('');
  }, [application, defaultBranchName, fiscalYear, todayBs]);

  const saveMut = useMutation({
    mutationFn: () =>
      api.put(`/recruitment/applications/${application.id}/service-contract`, {
        contractNo: form.contractNo,
        contractStartDateBs: form.contractStartDateBs,
        contractEndDateBs: form.contractEndDateBs,
        contractSalaryNpr: Number(form.contractSalaryNpr || 0),
        contractDepartment: form.contractDepartment || defaultBranchName,
        contractSignedDateBs: form.contractSignedDateBs,
        contractTerms: {
          caoName: form.caoName,
          caoTitle: form.caoTitle,
          witness1Name: form.witness1Name,
          witness2Name: form.witness2Name,
          clauses: form.customClausesText
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean),
        },
      }),
    onSuccess: (res: any) => {
      const data = res?.data || res;
      queryClient.invalidateQueries({ queryKey: ['recruitment-applications'] });
      queryClient.invalidateQueries({ queryKey: ['recruitment-selection'] });
      onSaved(data?.message || 'सेवा करार सम्झौता सुरक्षित गरियो।');
    },
    onError: (err: any) => {
      setError(err?.response?.data?.detail || err?.message || 'करार सम्झौता सुरक्षित गर्न सकिएन।');
    },
  });

  if (!application) return null;

  const fullName = application.fullNameNp || application.full_name_np;
  const postTitle = application.postTitle || application.post_title;
  const vacancyNo = application.vacancyNo || application.vacancy_no;
  const citizenshipNo = application.citizenshipNo || application.citizenship_no || '-';
  const address = application.permanentAddress || application.permanent_address || '-';
  const phone = application.contactPhone || application.contact_phone || '-';

  const clausesList = form.customClausesText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const salaryText = Number(form.contractSalaryNpr || 0).toLocaleString('en-IN');

  return (
    <>
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.62)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1450,
        padding: '1rem',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          width: '100%',
          maxWidth: '720px',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '1.35rem',
          borderTop: '4px solid #19478C',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <FileSignature size={19} color="#19478C" /> सेवा करार सम्झौता (Service Contract Agreement)
            </h3>
            <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px' }}>
              {fullName} • {postTitle} (विज्ञापन नं. {vacancyNo})
            </div>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.7rem' }}>
          <div>
            <label style={labelStyle}>करार सम्झौता नं.*</label>
            <input type="text" value={form.contractNo} onChange={(e) => setForm({ ...form, contractNo: e.target.value })} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>सम्झौता मिति (वि.सं.)*</label>
            <input type="text" value={form.contractSignedDateBs} onChange={(e) => setForm({ ...form, contractSignedDateBs: e.target.value })} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>आधिकारिक कार्यस्थल शाखा*</label>
            <select value={form.contractDepartment} onChange={(e) => setForm({ ...form, contractDepartment: e.target.value })} style={inputStyle}>
              {withCurrentOption(form.contractDepartment).map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>करार सुरु मिति (वि.सं.)*</label>
            <input type="text" value={form.contractStartDateBs} onChange={(e) => setForm({ ...form, contractStartDateBs: e.target.value })} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>करार समाप्त मिति (वि.सं.)*</label>
            <input type="text" value={form.contractEndDateBs} onChange={(e) => setForm({ ...form, contractEndDateBs: e.target.value })} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>मासिक पारिश्रमिक (रु.)*</label>
            <input type="number" min="0" value={form.contractSalaryNpr} onChange={(e) => setForm({ ...form, contractSalaryNpr: Number(e.target.value) })} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>प्रथम पक्ष (प्र.प्र.अ. को नाम)</label>
            <input type="text" placeholder="प्रमुख प्रशासकीय अधिकृतको नाम" value={form.caoName} onChange={(e) => setForm({ ...form, caoName: e.target.value })} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>साक्षी १ को नाम</label>
            <input type="text" placeholder="शाखा प्रमुख / अधिकृत" value={form.witness1Name} onChange={(e) => setForm({ ...form, witness1Name: e.target.value })} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>साक्षी २ को नाम</label>
            <input type="text" placeholder="साक्षीको नाम" value={form.witness2Name} onChange={(e) => setForm({ ...form, witness2Name: e.target.value })} style={inputStyle} />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={labelStyle}>सेवा करारका शर्तहरू (प्रत्येक हरफ एक बुँदा)</label>
            <textarea
              rows={5}
              value={form.customClausesText}
              onChange={(e) => setForm({ ...form, customClausesText: e.target.value })}
              style={{ ...inputStyle, fontFamily: 'inherit', lineHeight: 1.5 }}
            />
          </div>
        </div>

        {error && <div style={{ fontSize: '0.8rem', color: '#B91C1C', fontWeight: 700 }}>{error}</div>}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid #F1F5F9' }}>
          <button
            type="button"
            onClick={() => setShowPrintPreview(true)}
            style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', backgroundColor: '#047857', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Printer size={15} /> आधिकारिक लेटरहेडमा A4 करार पत्र प्रिन्ट / PDF
          </button>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: '0.5rem 0.95rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
            >
              बन्द
            </button>
            <button
              type="button"
              disabled={saveMut.isPending}
              onClick={() => saveMut.mutate()}
              style={{ padding: '0.5rem 1.15rem', borderRadius: '8px', border: 'none', backgroundColor: '#19478C', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Save size={15} /> {saveMut.isPending ? 'सुरक्षित हुँदैछ...' : 'करार विवरण सुरक्षित गर्नुहोस्'}
            </button>
          </div>
        </div>
      </div>
    </div>

    {/* OFFICIAL CENTRAL LETTERHEAD PRINT PREVIEW: SERVICE CONTRACT AGREEMENT */}
    <CentralPrintPreviewModal
      isOpen={showPrintPreview}
      onClose={() => setShowPrintPreview(false)}
      title={`सेवा करार सम्झौता पत्र — ${fullName} (आधिकारिक लेटरहेड A4)`}
      targetElementId="printable-service-contract-sheet"
    >
      <CentralDocumentSheet
        id="printable-service-contract-sheet"
        palikaName={palikaName}
        palikaNameEn={letterhead.palikaNameEn}
        localGovType={letterhead.localGovType}
        officeTitle={letterhead.officeTitle}
        location={letterhead.location}
        provinceCountry={letterhead.provinceCountry}
        establishedYear={letterhead.establishedYear}
        activeFiscalYear={letterhead.activeFiscalYear || fiscalYear}
        patraSankhya={letterhead.activeFiscalYear || fiscalYear}
        chalaniNo={form.contractNo || vacancyNo}
        branchTitle={form.contractDepartment || defaultBranchName || 'प्रशासन शाखा'}
        documentTitle="सेवा करार सम्झौता पत्र (Service Contract Agreement)"
        slogan={letterhead.slogan}
        website={letterhead.website}
        email={letterhead.email}
        phone={letterhead.phone}
        logoUrl={letterhead.logoUrl}
        emblemUrl={letterhead.emblemUrl}
        dateBs={toNep(form.contractSignedDateBs || todayBs)}
        dateAd={letterhead.dateAd}
        showWatermark={true}
        showFooter={true}
      >
        <div style={{ padding: '0.4rem 0.25rem', fontSize: '0.88rem', lineHeight: 1.65, color: '#0F172A' }}>
          <p style={{ textAlign: 'justify', margin: '0 0 0.75rem' }}>
            प्रस्तुत सेवा करार सम्झौता <strong>{palikaName}</strong> (यसपछि “प्रथम पक्ष” भनिएको) र <strong>{address}</strong> निवासी नागरिकता प्रमाणपत्र नं. <strong>{citizenshipNo}</strong> का श्री <strong>{fullName}</strong> (यसपछि “द्वितीय पक्ष” भनिएको) बीच विज्ञापन नं. <strong>{vacancyNo}</strong> को पदपूर्ति समितिको छनौट निर्णय बमोजिम देहायका विवरण र शर्तहरूको अधीनमा रही करार सेवामा कामकाज गर्न यो सम्झौता सम्पन्न गरिएको छ:
          </p>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', marginBottom: '0.85rem' }}>
            <tbody>
              <tr>
                <th style={{ border: '1px solid #475569', backgroundColor: '#F1F5F9', padding: '5px 8px', textAlign: 'left', width: '24%' }}>करार पद / सेवा</th>
                <td style={{ border: '1px solid #475569', padding: '5px 8px', fontWeight: 700, width: '26%' }}>{postTitle}</td>
                <th style={{ border: '1px solid #475569', backgroundColor: '#F1F5F9', padding: '5px 8px', textAlign: 'left', width: '24%' }}>आधिकारिक कार्यस्थल शाखा</th>
                <td style={{ border: '1px solid #475569', padding: '5px 8px', fontWeight: 700, width: '26%' }}>{form.contractDepartment || defaultBranchName}</td>
              </tr>
              <tr>
                <th style={{ border: '1px solid #475569', backgroundColor: '#F1F5F9', padding: '5px 8px', textAlign: 'left' }}>करार सुरु मिति (वि.सं.)</th>
                <td style={{ border: '1px solid #475569', padding: '5px 8px' }}>{toNep(form.contractStartDateBs)}</td>
                <th style={{ border: '1px solid #475569', backgroundColor: '#F1F5F9', padding: '5px 8px', textAlign: 'left' }}>करार समाप्त मिति (वि.सं.)</th>
                <td style={{ border: '1px solid #475569', padding: '5px 8px' }}>{toNep(form.contractEndDateBs)}</td>
              </tr>
              <tr>
                <th style={{ border: '1px solid #475569', backgroundColor: '#F1F5F9', padding: '5px 8px', textAlign: 'left' }}>मासिक पारिश्रमिक</th>
                <td style={{ border: '1px solid #475569', padding: '5px 8px', fontWeight: 700 }}>रु. {toNep(salaryText)}/- (प्रचलित स्केल बमोजिम)</td>
                <th style={{ border: '1px solid #475569', backgroundColor: '#F1F5F9', padding: '5px 8px', textAlign: 'left' }}>सम्पर्क मोबाइल</th>
                <td style={{ border: '1px solid #475569', padding: '5px 8px' }}>{phone}</td>
              </tr>
            </tbody>
          </table>

          <div style={{ fontWeight: 800, color: '#1E3A8A', marginBottom: '0.35rem' }}>सम्झौताका शर्तहरू:</div>
          <ol style={{ paddingLeft: '1.35rem', margin: '0 0 0.85rem' }}>
            {clausesList.map((cl, idx) => (
              <li key={idx} style={{ marginBottom: '0.3rem', textAlign: 'justify' }}>{cl}</li>
            ))}
          </ol>

          <p style={{ margin: '0 0 1rem', textAlign: 'justify', fontSize: '0.84rem' }}>
            माथि उल्लिखित सम्पूर्ण विवरण र शर्तहरू दुवै पक्षले पढी, बुझी र मन्जुर गरी आज मिति <strong>{toNep(form.contractSignedDateBs)}</strong> गतेका दिन देहायका साक्षीहरूको रोहवरमा आ–आफ्नो सहीछाप गर्यौं।
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '1.1rem', pageBreakInside: 'avoid' }}>
            <div style={{ border: '1px dashed #94A3B8', borderRadius: '6px', padding: '0.65rem 0.85rem', fontSize: '0.82rem' }}>
              <div style={{ fontWeight: 800, color: '#1E3A8A', borderBottom: '1px solid #CBD5E1', paddingBottom: '4px', marginBottom: '1.5rem' }}>
                प्रथम पक्षको तर्फबाट ({palikaName})
              </div>
              <div style={{ borderTop: '1px solid #0F172A', paddingTop: '4px' }}>
                <div>दस्तखत: _______________________</div>
                <div>नाम: {form.caoName || '................................'}</div>
                <div>पद: {form.caoTitle}</div>
                <div>कार्यालयको छाप:</div>
              </div>
            </div>
            <div style={{ border: '1px dashed #94A3B8', borderRadius: '6px', padding: '0.65rem 0.85rem', fontSize: '0.82rem' }}>
              <div style={{ fontWeight: 800, color: '#1E3A8A', borderBottom: '1px solid #CBD5E1', paddingBottom: '4px', marginBottom: '1.5rem' }}>
                द्वितीय पक्ष (करार सेवा कर्मचारी)
              </div>
              <div style={{ borderTop: '1px solid #0F172A', paddingTop: '4px' }}>
                <div>दस्तखत: _______________________</div>
                <div>नाम: <strong>{fullName}</strong></div>
                <div>पद: {postTitle}</div>
                <div>औँठा छाप (दायाँ / बायाँ):</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginTop: '0.9rem', fontSize: '0.8rem', pageBreakInside: 'avoid' }}>
            <div><strong>साक्षी १:</strong> {form.witness1Name || '................................'} &nbsp; दस्तखत: ____________</div>
            <div><strong>साक्षी २:</strong> {form.witness2Name || '................................'} &nbsp; दस्तखत: ____________</div>
          </div>
        </div>
      </CentralDocumentSheet>
    </CentralPrintPreviewModal>
    </>
  );
};

/* ──────────────────────────────────────────────────────────────────────────
 * MAIN TAB COMPONENT: छनौट निर्णय, योग्यताक्रम तथा सेवा करार
 * ────────────────────────────────────────────────────────────────────────── */
interface SelectionAndContractTabProps {
  vacancies: any[];
  fiscalYear: string;
  letterhead: OfficialLetterheadProps;
  onOpenOnboard: (app: any) => void;
  onOpenRemoveHrms: (app: any) => void;
  onOpenContract: (app: any) => void;
  onOpenAppointment: (app: any) => void;
}

interface CandidateDraft {
  applicationId: string;
  writtenScore: string;
  practicalScore: string;
  interviewScore: string;
  selectionStatus: string;
  alternateRank: string;
  selectionRemarks: string;
}

export const SelectionAndContractTab: React.FC<SelectionAndContractTabProps> = ({
  vacancies,
  fiscalYear,
  letterhead,
  onOpenOnboard,
  onOpenRemoveHrms,
  onOpenContract,
  onOpenAppointment,
}) => {
  const queryClient = useQueryClient();
  const { promptText, promptModal } = usePrompt();
  const { settings } = useTenant();
  const palikaName = letterhead.palikaName || settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const todayBs = letterhead.dateBs || getNepalTodayBs();
  const [showDecisionPrintPreview, setShowDecisionPrintPreview] = useState(false);

  const [selectedVacancyId, setSelectedVacancyId] = useState<string>('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!selectedVacancyId && vacancies.length > 0) {
      setSelectedVacancyId(String(vacancies[0].id));
    }
  }, [vacancies, selectedVacancyId]);

  const { data: selData, isLoading, refetch } = useQuery<any>({
    queryKey: ['recruitment-selection', selectedVacancyId],
    queryFn: async () => {
      const res: any = await api.get(`/recruitment/vacancies/${selectedVacancyId}/selection-decision`);
      return res?.data || res;
    },
    enabled: Boolean(selectedVacancyId),
  });

  const [decisionNo, setDecisionNo] = useState('');
  const [decisionDateBs, setDecisionDateBs] = useState(todayBs);
  const [joiningDeadlineDays, setJoiningDeadlineDays] = useState(7);
  const [publishedStatus, setPublishedStatus] = useState<'PUBLISHED' | 'DRAFT'>('PUBLISHED');
  const [noticeRemarks, setNoticeRemarks] = useState('');
  const [committeeMembers, setCommitteeMembers] = useState(DEFAULT_COMMITTEE_MEMBERS);
  const [drafts, setDrafts] = useState<Record<string, CandidateDraft>>({});

  const candidates: any[] = selData?.candidates || [];
  const vacancyInfo = selData?.vacancy;

  useEffect(() => {
    if (!selData) return;
    const dec = selData.decision || {};
    setDecisionNo(dec.decisionNo || `निर्णय-${fiscalYear}-${vacancyInfo?.vacancyNo || '०१'}`);
    setDecisionDateBs(dec.decisionDateBs || todayBs);
    setJoiningDeadlineDays(Number(dec.joiningDeadlineDays || 7));
    setPublishedStatus(dec.publishedStatus === 'DRAFT' ? 'DRAFT' : 'PUBLISHED');
    setNoticeRemarks(
      dec.noticeRemarks ||
        'मुख्य सूचीमा सिफारिस भएका उम्मेदवारहरूले यो सूचना प्रकाशित भएको मितिले तोकिएको म्यादभित्र सक्कल कागजातसहित सेवा करार सम्झौताका लागि कार्यालयमा सम्पर्क गर्नुहुन अनुरोध छ। म्यादभित्र सम्पर्कमा नआएमा वैकल्पिक सूचीबाट योग्यताक्रमअनुसार सिफारिस गरिनेछ।'
    );
    setCommitteeMembers(
      Array.isArray(dec.committeeMembers) && dec.committeeMembers.length > 0
        ? dec.committeeMembers
        : DEFAULT_COMMITTEE_MEMBERS
    );

    const map: Record<string, CandidateDraft> = {};
    for (const c of selData.candidates || []) {
      map[c.id] = {
        applicationId: c.id,
        writtenScore: c.writtenScore != null ? String(c.writtenScore) : '',
        practicalScore: c.practicalScore != null ? String(c.practicalScore) : '',
        interviewScore: c.interviewScore != null ? String(c.interviewScore) : '',
        selectionStatus: c.selectionStatus || '',
        alternateRank: c.alternateRank != null ? String(c.alternateRank) : '',
        selectionRemarks: c.selectionRemarks || '',
      };
    }
    setDrafts(map);
  }, [selData, fiscalYear, todayBs, vacancyInfo?.vacancyNo]);

  const computeTotal = (d?: CandidateDraft): number | null => {
    if (!d) return null;
    const parts = [d.writtenScore, d.practicalScore, d.interviewScore]
      .filter((x) => x !== '' && !Number.isNaN(Number(x)))
      .map(Number);
    if (parts.length === 0) return null;
    return Math.round(parts.reduce((a, b) => a + b, 0) * 100) / 100;
  };

  const handleAutoAssignMerit = () => {
    const openings = Number(vacancyInfo?.openingsCount || 1);
    const ranked = candidates
      .map((c) => ({ id: c.id, tot: computeTotal(drafts[c.id]) }))
      .filter((x) => x.tot !== null)
      .sort((a, b) => (b.tot as number) - (a.tot as number));

    if (ranked.length === 0) {
      setNotice({ type: 'error', text: 'पहिले कम्तीमा एक उम्मेदवारको लिखित/प्रयोगात्मक/अन्तर्वार्ता अंक प्रविष्ट गर्नुहोस्।' });
      return;
    }

    setDrafts((prev) => {
      const next = { ...prev };
      ranked.forEach((item, idx) => {
        const cur = next[item.id];
        if (!cur) return;
        if (idx < openings) {
          next[item.id] = { ...cur, selectionStatus: 'MAIN', alternateRank: '' };
        } else if (idx < openings + 3) {
          next[item.id] = {
            ...cur,
            selectionStatus: 'ALTERNATE',
            alternateRank: String(idx - openings + 1),
          };
        } else {
          next[item.id] = { ...cur, selectionStatus: 'NOT_SELECTED', alternateRank: '' };
        }
      });
      return next;
    });
    setNotice({
      type: 'success',
      text: `योग्यताक्रमअनुसार शीर्ष ${toNep(openings)} जना मुख्य (Main) र पछिल्ला उम्मेदवारहरू वैकल्पिक (Alternate) मा स्वतः राखियो। सुरक्षित गर्न "छनौट निर्णय सुरक्षित गर्नुहोस्" मा क्लिक गर्नुहोस्।`,
    });
  };

  const saveDecisionMut = useMutation({
    mutationFn: () => {
      const payloadCandidates = candidates.map((c) => {
        const d = drafts[c.id];
        const tot = computeTotal(d);
        return {
          applicationId: c.id,
          writtenScore: d?.writtenScore !== '' ? Number(d.writtenScore) : null,
          practicalScore: d?.practicalScore !== '' ? Number(d.practicalScore) : null,
          interviewScore: d?.interviewScore !== '' ? Number(d.interviewScore) : null,
          totalScore: tot,
          selectionStatus: d?.selectionStatus || null,
          alternateRank:
            d?.selectionStatus === 'ALTERNATE' && d?.alternateRank
              ? Number(d.alternateRank)
              : d?.selectionStatus === 'ALTERNATE'
              ? 1
              : null,
          selectionRemarks: d?.selectionRemarks || null,
        };
      });
      return api.post(`/recruitment/vacancies/${selectedVacancyId}/selection-decision`, {
        decisionNo,
        decisionDateBs,
        joiningDeadlineDays: Number(joiningDeadlineDays || 7),
        committeeMembers,
        noticeRemarks,
        publishedStatus,
        candidates: payloadCandidates,
      });
    },
    onSuccess: (res: any) => {
      const data = res?.data || res;
      queryClient.invalidateQueries({ queryKey: ['recruitment-selection', selectedVacancyId] });
      queryClient.invalidateQueries({ queryKey: ['recruitment-applications'] });
      queryClient.invalidateQueries({ queryKey: ['recruitment-public-results'] });
      setNotice({
        type: 'success',
        text:
          (data?.message || 'छनौट निर्णय सफलतापूर्वक सुरक्षित भयो।') +
          (publishedStatus === 'PUBLISHED' ? ' सार्वजनिक पोर्टल (/recruitment) मा प्रकाशित भइसकेको छ।' : ' (मस्यौदाको रूपमा सुरक्षित)'),
      });
    },
    onError: (err: any) => {
      setNotice({ type: 'error', text: err?.response?.data?.detail || err?.message || 'सुरक्षित गर्न सकिएन।' });
    },
  });

  const promoteMut = useMutation({
    mutationFn: ({ appId, reason }: { appId: string; reason: string }) =>
      api.post(`/recruitment/applications/${appId}/promote-alternate`, { reason }),
    onSuccess: (res: any) => {
      const data = res?.data || res;
      queryClient.invalidateQueries({ queryKey: ['recruitment-selection', selectedVacancyId] });
      queryClient.invalidateQueries({ queryKey: ['recruitment-applications'] });
      queryClient.invalidateQueries({ queryKey: ['recruitment-public-results'] });
      setNotice({ type: 'success', text: data?.message || 'वैकल्पिक उम्मेदवार मुख्यमा सिफारिस गरियो।' });
    },
    onError: (err: any) => {
      setNotice({ type: 'error', text: err?.response?.data?.detail || err?.message });
    },
  });

  const publishNoticeMut = useMutation({
    mutationFn: () =>
      api.post(`/recruitment/vacancies/${selectedVacancyId}/publish-to-notice-portal`, {}),
    onSuccess: (res: any) => {
      const data = res?.data || res;
      queryClient.invalidateQueries({ queryKey: ['recruitment-selection', selectedVacancyId] });
      queryClient.invalidateQueries({ queryKey: ['recruitment-public-results'] });
      queryClient.invalidateQueries({ queryKey: ['public-notices-public'] });
      queryClient.invalidateQueries({ queryKey: ['public-notices-admin'] });
      setPublishedStatus('PUBLISHED');
      setNotice({
        type: 'success',
        text: data?.message || 'अन्तिम नतिजा एकीकृत सूचना पोर्टल (/notices) मा प्रकाशित भयो!',
      });
    },
    onError: (err: any) => {
      setNotice({
        type: 'error',
        text: err?.response?.data?.detail || err?.message || 'एकीकृत सूचना पोर्टलमा प्रकाशित गर्न सकिएन।',
      });
    },
  });

  const mainCandidates = useMemo(
    () => candidates.filter((c) => (drafts[c.id]?.selectionStatus || c.selectionStatus) === 'MAIN'),
    [candidates, drafts]
  );
  const altCandidates = useMemo(
    () =>
      candidates
        .filter((c) => (drafts[c.id]?.selectionStatus || c.selectionStatus) === 'ALTERNATE')
        .sort(
          (a, b) =>
            Number(drafts[a.id]?.alternateRank || a.alternateRank || 99) -
            Number(drafts[b.id]?.alternateRank || b.alternateRank || 99)
        ),
    [candidates, drafts]
  );

  const handlePrintSelectionDecision = () => {
    setShowDecisionPrintPreview(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Top Vacancy Picker & Actions */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #E2E8F0',
          borderTop: '4px solid #19478C',
          padding: '1.1rem 1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Award size={20} color="#19478C" /> छनौट निर्णय, वैकल्पिक सूची तथा सेवा करार व्यवस्थापन
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#475569' }}>
              विज्ञापनअनुसार प्राप्ताङ्क, मुख्य तथा वैकल्पिक उम्मेदवार सिफारिस निर्णय (A4 PDF), सेवा करार सम्झौता र HRMS पदस्थापन (Add / Remove)
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              value={selectedVacancyId}
              onChange={(e) => setSelectedVacancyId(e.target.value)}
              style={{ ...inputStyle, width: 'auto', minWidth: '260px', fontWeight: 700, borderColor: '#19478C', backgroundColor: '#EFF6FF', color: '#1E3A8A' }}
            >
              {vacancies.length === 0 ? (
                <option value="">कुनै विज्ञापन उपलब्ध छैन</option>
              ) : (
                vacancies.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.vacancyNo || v.vacancy_no} — {v.title} (पद: {toNep(v.openingsCount || v.openings_count || 1)})
                  </option>
                ))
              )}
            </select>
            <button
              type="button"
              onClick={() => refetch()}
              style={{ padding: '0.48rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 700, fontSize: '0.8rem' }}
            >
              <RefreshCw size={14} /> ताजा
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.6rem' }}>
          <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderLeft: '4px solid #19478C', borderRadius: '9px', padding: '0.65rem 0.8rem' }}>
            <div style={{ fontSize: '0.72rem', color: '#475569', fontWeight: 700 }}>कुल उम्मेदवार / माग पद</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A' }}>
              {toNep(candidates.length)} जना • पद {toNep(vacancyInfo?.openingsCount || 1)}
            </div>
          </div>
          <div style={{ backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', borderLeft: '4px solid #059669', borderRadius: '9px', padding: '0.65rem 0.8rem' }}>
            <div style={{ fontSize: '0.72rem', color: '#065F46', fontWeight: 700 }}>मुख्य छनोट (Main)</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#065F46' }}>{toNep(mainCandidates.length)} जना</div>
          </div>
          <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderLeft: '4px solid #D97706', borderRadius: '9px', padding: '0.65rem 0.8rem' }}>
            <div style={{ fontSize: '0.72rem', color: '#92400E', fontWeight: 700 }}>वैकल्पिक (Alternate)</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#92400E' }}>{toNep(altCandidates.length)} जना</div>
          </div>
          <div style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderLeft: '4px solid #2563EB', borderRadius: '9px', padding: '0.65rem 0.8rem' }}>
            <div style={{ fontSize: '0.72rem', color: '#1E40AF', fontWeight: 700 }}>सेवा करार सम्पन्न</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#1E40AF' }}>
              {toNep(candidates.filter((c) => c.contractNo).length)} जना
            </div>
          </div>
          <div style={{ backgroundColor: '#F5F3FF', border: '1px solid #DDD6FE', borderLeft: '4px solid #7C3AED', borderRadius: '9px', padding: '0.65rem 0.8rem' }}>
            <div style={{ fontSize: '0.72rem', color: '#5B21B6', fontWeight: 700 }}>HRMS पदस्थापन</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#5B21B6' }}>
              {toNep(candidates.filter((c) => c.onboardedEmployeeId).length)} जना
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <div
          style={{
            padding: '0.7rem 1rem',
            borderRadius: '10px',
            border: `1px solid ${notice.type === 'success' ? '#86EFAC' : '#FCA5A5'}`,
            backgroundColor: notice.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            color: notice.type === 'success' ? '#166534' : '#991B1B',
            fontWeight: 700,
            fontSize: '0.83rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* SECTION 1: MERIT LIST & MAIN/ALTERNATE SELECTION TABLE */}
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0F172A' }}>
              १. योग्यताक्रम तथा मुख्य / वैकल्पिक उम्मेदवार छनौट तालिका
            </h3>
            <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
              लिखित, प्रयोगात्मक र अन्तर्वार्ता अंक प्रविष्ट गरी मुख्य र वैकल्पिक उम्मेदवार तोक्नुहोस्।
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleAutoAssignMerit}
              style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: '1px solid #FDE68A', backgroundColor: '#FFFBEB', color: '#92400E', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <BadgeCheck size={14} /> योग्यताक्रम अनुसार मुख्य/वैकल्पिक स्वतः तोक्नुहोस्
            </button>
            <button
              type="button"
              onClick={handlePrintSelectionDecision}
              style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', border: 'none', backgroundColor: '#047857', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Printer size={14} /> छनौट निर्णय A4 PDF / प्रिन्ट
            </button>
            <button
              type="button"
              disabled={publishNoticeMut.isPending}
              onClick={() => publishNoticeMut.mutate()}
              title="एकीकृत सूचना, सेवा प्रवाह, समाचार तथा गतिविधि पोर्टल (/notices) र मुख्यपृष्ठ ताजा सूचना Ticker मा प्रकाशित गर्नुहोस्"
              style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', border: 'none', backgroundColor: '#DC143C', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Megaphone size={14} /> {publishNoticeMut.isPending ? 'प्रकाशित हुँदैछ...' : 'एकीकृत सूचना पोर्टलमा Publish'}
            </button>
            <button
              type="button"
              disabled={saveDecisionMut.isPending}
              onClick={() => saveDecisionMut.mutate()}
              style={{ padding: '0.45rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#19478C', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Save size={14} /> {saveDecisionMut.isPending ? 'सुरक्षित हुँदैछ...' : 'छनौट निर्णय सुरक्षित गर्नुहोस्'}
            </button>
          </div>
        </div>

        {isLoading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>विवरण लोड हुँदैछ...</div>
        ) : candidates.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', color: '#64748B' }}>
            यस विज्ञापनमा हाल कुनै उम्मेदवार दर्ता छैनन्।
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#F1F5F9', borderBottom: '2px solid #CBD5E1' }}>
                  <th style={{ padding: '0.55rem', textAlign: 'center' }}>क्र.</th>
                  <th style={{ padding: '0.55rem', textAlign: 'left' }}>उम्मेदवार / रोल नं.</th>
                  <th style={{ padding: '0.55rem', textAlign: 'center', width: '74px' }}>लिखित</th>
                  <th style={{ padding: '0.55rem', textAlign: 'center', width: '74px' }}>प्रयोगात्मक</th>
                  <th style={{ padding: '0.55rem', textAlign: 'center', width: '74px' }}>अन्तर्वार्ता</th>
                  <th style={{ padding: '0.55rem', textAlign: 'center', width: '68px' }}>जम्मा</th>
                  <th style={{ padding: '0.55rem', textAlign: 'left', width: '155px' }}>छनौट अवस्था</th>
                  <th style={{ padding: '0.55rem', textAlign: 'center', width: '65px' }}>वैक. क्र.</th>
                  <th style={{ padding: '0.55rem', textAlign: 'left' }}>कैफियत / द्रुत कार्य</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((c, idx) => {
                  const d = drafts[c.id] || {
                    applicationId: c.id,
                    writtenScore: '',
                    practicalScore: '',
                    interviewScore: '',
                    selectionStatus: '',
                    alternateRank: '',
                    selectionRemarks: '',
                  };
                  const tot = computeTotal(d);
                  const isMain = d.selectionStatus === 'MAIN';
                  const isAlt = d.selectionStatus === 'ALTERNATE';
                  return (
                    <tr
                      key={c.id}
                      style={{
                        borderBottom: '1px solid #E2E8F0',
                        backgroundColor: isMain ? '#F0FDF4' : isAlt ? '#FFFBEB' : '#FFFFFF',
                      }}
                    >
                      <td style={{ padding: '0.5rem', textAlign: 'center', fontWeight: 700 }}>{toNep(idx + 1)}</td>
                      <td style={{ padding: '0.5rem' }}>
                        <div style={{ fontWeight: 800, color: '#0F172A' }}>{c.fullNameNp}</div>
                        <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                          {c.admitCardRollNo || c.applicationNo} • {c.inclusiveCategories || 'खुला'}
                          {c.onboardedEmployeeId && (
                            <span style={{ marginLeft: '6px', backgroundColor: '#DCFCE7', color: '#166534', padding: '1px 6px', borderRadius: '999px', fontWeight: 800 }}>
                              {c.onboardedEmployeeId}
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '0.4rem' }}>
                        <input
                          type="number"
                          step="0.5"
                          value={d.writtenScore}
                          onChange={(e) => setDrafts((p) => ({ ...p, [c.id]: { ...d, writtenScore: e.target.value } }))}
                          style={{ ...inputStyle, padding: '0.35rem', textAlign: 'center' }}
                        />
                      </td>
                      <td style={{ padding: '0.4rem' }}>
                        <input
                          type="number"
                          step="0.5"
                          value={d.practicalScore}
                          onChange={(e) => setDrafts((p) => ({ ...p, [c.id]: { ...d, practicalScore: e.target.value } }))}
                          style={{ ...inputStyle, padding: '0.35rem', textAlign: 'center' }}
                        />
                      </td>
                      <td style={{ padding: '0.4rem' }}>
                        <input
                          type="number"
                          step="0.5"
                          value={d.interviewScore}
                          onChange={(e) => setDrafts((p) => ({ ...p, [c.id]: { ...d, interviewScore: e.target.value } }))}
                          style={{ ...inputStyle, padding: '0.35rem', textAlign: 'center' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem', textAlign: 'center', fontWeight: 800, color: '#19478C' }}>
                        {tot != null ? toNep(tot) : '-'}
                      </td>
                      <td style={{ padding: '0.4rem' }}>
                        <select
                          value={d.selectionStatus}
                          onChange={(e) =>
                            setDrafts((p) => ({
                              ...p,
                              [c.id]: {
                                ...d,
                                selectionStatus: e.target.value,
                                alternateRank: e.target.value === 'ALTERNATE' ? d.alternateRank || '1' : '',
                              },
                            }))
                          }
                          style={{
                            ...inputStyle,
                            padding: '0.36rem 0.45rem',
                            fontWeight: 700,
                            color: isMain ? '#065F46' : isAlt ? '#92400E' : '#334155',
                          }}
                        >
                          <option value="">-- बाँकी --</option>
                          <option value="MAIN">✓ मुख्य छनोट (Main)</option>
                          <option value="ALTERNATE">★ वैकल्पिक (Alternate)</option>
                          <option value="NOT_SELECTED">असफल / छनोट नभएको</option>
                          <option value="ABSENT">अनुपस्थित</option>
                        </select>
                      </td>
                      <td style={{ padding: '0.4rem', textAlign: 'center' }}>
                        {isAlt ? (
                          <input
                            type="number"
                            min="1"
                            value={d.alternateRank}
                            onChange={(e) => setDrafts((p) => ({ ...p, [c.id]: { ...d, alternateRank: e.target.value } }))}
                            style={{ ...inputStyle, padding: '0.35rem', textAlign: 'center' }}
                          />
                        ) : (
                          <span style={{ color: '#94A3B8' }}>-</span>
                        )}
                      </td>
                      <td style={{ padding: '0.4rem' }}>
                        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                          <input
                            type="text"
                            placeholder="कैफियत..."
                            value={d.selectionRemarks}
                            onChange={(e) => setDrafts((p) => ({ ...p, [c.id]: { ...d, selectionRemarks: e.target.value } }))}
                            style={{ ...inputStyle, padding: '0.35rem 0.5rem' }}
                          />
                          {isAlt && (
                            <button
                              type="button"
                              onClick={async () => {
                                const reason = await promptText({
                                  title: 'वैकल्पिक उम्मेदवार सिफारिस',
                                  message: `${c.fullNameNp} लाई वैकल्पिक सूचीबाट मुख्य छनोटमा सिफारिस गर्नुको कारण लेख्नुहोस्:`,
                                  defaultValue: 'मुख्य उम्मेदवार तोकिएको म्यादभित्र सम्पर्कमा नआएकोले',
                                  confirmText: 'मुख्य बनाउनुहोस्',
                                });
                                if (reason !== null) promoteMut.mutate({ appId: c.id, reason });
                              }}
                              title="मुख्य उम्मेदवार नआएमा यो वैकल्पिक उम्मेदवारलाई मुख्य छनोटमा सिफारिस गर्नुहोस्"
                              style={{ padding: '0.36rem 0.55rem', borderRadius: '7px', border: '1px solid #F59E0B', backgroundColor: '#FEF3C7', color: '#92400E', fontWeight: 700, fontSize: '0.72rem', cursor: 'pointer', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                            >
                              <ArrowUpCircle size={13} /> मुख्य बनाउनुहोस्
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Committee Decision Metadata */}
        <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#1E3A8A', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Users size={15} /> पदपूर्ति समितिको निर्णय विवरण (A4 सूचनामा प्रिन्ट हुने)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.6rem' }}>
            <div>
              <label style={labelStyle}>निर्णय नं.</label>
              <input type="text" value={decisionNo} onChange={(e) => setDecisionNo(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>निर्णय मिति (वि.सं.)</label>
              <input type="text" value={decisionDateBs} onChange={(e) => setDecisionDateBs(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>करार सम्झौता म्याद (दिन)</label>
              <input type="number" min="1" value={joiningDeadlineDays} onChange={(e) => setJoiningDeadlineDays(Number(e.target.value))} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>सार्वजनिक पोर्टल (/recruitment) प्रकाशन</label>
              <select
                value={publishedStatus}
                onChange={(e) => setPublishedStatus(e.target.value as 'PUBLISHED' | 'DRAFT')}
                style={{
                  ...inputStyle,
                  fontWeight: 700,
                  color: publishedStatus === 'PUBLISHED' ? '#065F46' : '#92400E',
                  backgroundColor: publishedStatus === 'PUBLISHED' ? '#ECFDF5' : '#FFFBEB',
                  borderColor: publishedStatus === 'PUBLISHED' ? '#A7F3D0' : '#FDE68A',
                }}
              >
                <option value="PUBLISHED">✓ सार्वजनिक पोर्टलमा प्रकाशित (Public)</option>
                <option value="DRAFT">मस्यौदा — आन्तरिक मात्र (Draft)</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.6rem' }}>
            {committeeMembers.map((m, i) => (
              <div key={i} style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.55rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#19478C', marginBottom: '4px' }}>{m.role} ({m.designation})</div>
                <input
                  type="text"
                  placeholder={`${m.role} को नाम`}
                  value={m.name}
                  onChange={(e) =>
                    setCommitteeMembers((prev) =>
                      prev.map((item, idx) => (idx === i ? { ...item, name: e.target.value } : item))
                    )
                  }
                  style={{ ...inputStyle, padding: '0.35rem 0.5rem' }}
                />
              </div>
            ))}
          </div>
          <div>
            <label style={labelStyle}>नतिजा प्रकाशन सूचना / कैफियत</label>
            <textarea rows={2} value={noticeRemarks} onChange={(e) => setNoticeRemarks(e.target.value)} style={inputStyle} />
          </div>
        </div>
      </div>

      {/* SECTION 2: SERVICE CONTRACT AGREEMENT & HRMS ONBOARDING (ADD / REMOVE) */}
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <FileSignature size={18} color="#047857" /> २. मुख्य तथा वैकल्पिक उम्मेदवारहरूको सेवा करार सम्झौता र HRMS पदस्थापन
          </h3>
          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
            छनोट भएका उम्मेदवारसँग सेवा करार सम्झौता पत्र तयार गरी प्रिन्ट गर्नुहोस्, HRMS मा Add गर्नुहोस् वा आवश्यक परे हटाउनुहोस् (Undo Add)।
          </div>
        </div>

        {mainCandidates.length === 0 && altCandidates.length === 0 ? (
          <div style={{ padding: '1.5rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', color: '#64748B', fontSize: '0.84rem' }}>
            <AlertTriangle size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
            माथिको तालिकामा कम्तीमा एक उम्मेदवारलाई “मुख्य छनोट (Main)” वा “वैकल्पिक (Alternate)” तोकी सुरक्षित गर्नुहोस्।
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '0.75rem' }}>
            {[...mainCandidates, ...altCandidates].map((c) => {
              const st = drafts[c.id]?.selectionStatus || c.selectionStatus;
              const isMain = st === 'MAIN';
              const empId = c.onboardedEmployeeId || c.onboarded_employee_id;
              return (
                <div
                  key={c.id}
                  style={{
                    border: `1.5px solid ${isMain ? '#A7F3D0' : '#FDE68A'}`,
                    backgroundColor: isMain ? '#F0FDF4' : '#FFFBEB',
                    borderRadius: '12px',
                    padding: '0.9rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.55rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <div>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: isMain ? '#059669' : '#D97706',
                          color: '#FFFFFF',
                        }}
                      >
                        {isMain ? 'मुख्य छनोट (MAIN)' : `वैकल्पिक नं. ${toNep(drafts[c.id]?.alternateRank || c.alternateRank || 1)}`}
                      </span>
                      <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>{c.fullNameNp}</div>
                      <div style={{ fontSize: '0.74rem', color: '#475569' }}>
                        रोल नं.: {c.admitCardRollNo || c.applicationNo} • फोन: {c.contactPhone}
                      </div>
                    </div>
                    {empId && (
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, backgroundColor: '#DCFCE7', color: '#166534', border: '1px solid #86EFAC', padding: '2px 8px', borderRadius: '999px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 size={12} /> {empId}
                      </span>
                    )}
                  </div>

                  {c.contractNo && (
                    <div style={{ fontSize: '0.75rem', backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.45rem 0.65rem', color: '#1E293B' }}>
                      <div><strong>करार नं.:</strong> {c.contractNo} ({toNep(c.contractStartDateBs)} – {toNep(c.contractEndDateBs)})</div>
                      <div><strong>शाखा:</strong> {c.contractDepartment || '-'} • <strong>पारिश्रमिक:</strong> रु. {toNep(Number(c.contractSalaryNpr || 0).toLocaleString('en-IN'))}</div>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.2rem' }}>
                    <button
                      type="button"
                      onClick={() => onOpenContract(c)}
                      style={{ padding: '0.4rem 0.7rem', borderRadius: '7px', border: 'none', backgroundColor: '#19478C', color: '#FFFFFF', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <FileSignature size={13} /> {c.contractNo ? 'करार सम्पादन / प्रिन्ट' : 'सेवा करार बनाउनुहोस्'}
                    </button>

                    {empId ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenAppointment(c)}
                          style={{ padding: '0.4rem 0.65rem', borderRadius: '7px', border: '1px solid #F59E0B', backgroundColor: '#FEF3C7', color: '#92400E', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Award size={13} /> नियुक्ति पत्र
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenRemoveHrms(c)}
                          style={{ padding: '0.4rem 0.65rem', borderRadius: '7px', border: '1px solid #FECACA', backgroundColor: '#FEF2F2', color: '#DC2626', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <UserMinus size={13} /> HRMS बाट हटाउनुहोस्
                        </button>
                      </>
                    ) : (
                      isMain && (
                        <button
                          type="button"
                          onClick={() => onOpenOnboard(c)}
                          style={{ padding: '0.4rem 0.7rem', borderRadius: '7px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <UserPlus size={13} /> HRMS मा Add गर्नुहोस्
                        </button>
                      )
                    )}
                    {empId && (
                      <a
                        href="/app/employees"
                        style={{ padding: '0.4rem 0.65rem', borderRadius: '7px', border: '1px solid #A7F3D0', backgroundColor: '#FFFFFF', color: '#065F46', fontWeight: 700, fontSize: '0.75rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <UserCheck size={13} /> HRMS हेर्नुहोस्
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* OFFICIAL CENTRAL LETTERHEAD PRINT PREVIEW: SELECTION DECISION & ALTERNATE LIST */}
      <CentralPrintPreviewModal
        isOpen={showDecisionPrintPreview}
        onClose={() => setShowDecisionPrintPreview(false)}
        title={`अन्तिम नतिजा तथा छनौट निर्णय — ${vacancyInfo?.title || ''} (आधिकारिक लेटरहेड A4)`}
        targetElementId="printable-selection-decision-sheet"
      >
        <CentralDocumentSheet
          id="printable-selection-decision-sheet"
          palikaName={palikaName}
          palikaNameEn={letterhead.palikaNameEn}
          localGovType={letterhead.localGovType}
          officeTitle={letterhead.officeTitle}
          location={letterhead.location}
          provinceCountry={letterhead.provinceCountry}
          establishedYear={letterhead.establishedYear}
          activeFiscalYear={letterhead.activeFiscalYear || fiscalYear}
          patraSankhya={letterhead.activeFiscalYear || fiscalYear}
          chalaniNo={decisionNo || vacancyInfo?.vacancyNo || '-'}
          branchTitle="कर्मचारी पदपूर्ति तथा छनौट समिति"
          documentTitle="अन्तिम नतिजा प्रकाशन तथा वैकल्पिक उम्मेदवारसहितको छनौट निर्णय"
          slogan={letterhead.slogan}
          website={letterhead.website}
          email={letterhead.email}
          phone={letterhead.phone}
          logoUrl={letterhead.logoUrl}
          emblemUrl={letterhead.emblemUrl}
          dateBs={toNep(decisionDateBs || todayBs)}
          dateAd={letterhead.dateAd}
          showWatermark={true}
          showFooter={true}
        >
          <div style={{ padding: '0.4rem 0.25rem', fontSize: '0.86rem', lineHeight: 1.6, color: '#0F172A' }}>
            <p style={{ textAlign: 'justify', margin: '0 0 0.75rem' }}>
              यस कार्यालयको विज्ञापन नं. <strong>{vacancyInfo?.vacancyNo || '-'}</strong>, पद <strong>{vacancyInfo?.title || '-'}</strong> ({vacancyInfo?.level || '-'}, {vacancyInfo?.employmentType || 'करार सेवा'}, माग पद संख्या: <strong>{toNep(vacancyInfo?.openingsCount || 1)}</strong>) का लागि सञ्चालन गरिएको परीक्षामा सहभागी उम्मेदवारहरूको प्राप्ताङ्क र योग्यताक्रमका आधारमा पदपूर्ति समितिको मिति <strong>{toNep(decisionDateBs)}</strong> को निर्णय (निर्णय नं. <strong>{decisionNo}</strong>) अनुसार देहायबमोजिमका मुख्य तथा वैकल्पिक उम्मेदवारहरूलाई सेवा करार नियुक्तिका लागि सिफारिस गर्ने निर्णय गरिएको छ।
            </p>

            <div style={{ fontWeight: 800, color: '#1E3A8A', margin: '0.65rem 0 0.35rem' }}>
              १. मुख्य छनोटमा सिफारिस भएका उम्मेदवारहरू (Main Selected List):
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', marginBottom: '0.85rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#F1F5F9' }}>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '7%' }}>क्र.सं.</th>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '15%' }}>रोल / दर्ता नं.</th>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '24%' }}>उम्मेदवारको नाम, थर</th>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '20%' }}>ठेगाना</th>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '10%' }}>समूह</th>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '9%' }}>प्राप्ताङ्क</th>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '15%' }}>कैफियत</th>
                </tr>
              </thead>
              <tbody>
                {mainCandidates.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ border: '1px solid #334155', padding: '8px', textAlign: 'center', color: '#64748B' }}>
                      कुनै मुख्य उम्मेदवार सूचीकृत छैन।
                    </td>
                  </tr>
                ) : (
                  mainCandidates.map((c, idx) => {
                    const d = drafts[c.id];
                    const tot = computeTotal(d) ?? c.totalScore;
                    return (
                      <tr key={c.id}>
                        <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center' }}>{toNep(idx + 1)}</td>
                        <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center' }}>{c.admitCardRollNo || c.applicationNo || '-'}</td>
                        <td style={{ border: '1px solid #334155', padding: '5px', fontWeight: 700 }}>{c.fullNameNp}</td>
                        <td style={{ border: '1px solid #334155', padding: '5px' }}>{c.permanentAddress || '-'}</td>
                        <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center' }}>{c.inclusiveCategories || 'खुला'}</td>
                        <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center', fontWeight: 700 }}>{tot != null ? toNep(tot) : '-'}</td>
                        <td style={{ border: '1px solid #334155', padding: '5px' }}>{d?.selectionRemarks || c.selectionRemarks || 'मुख्य सिफारिस'}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            <div style={{ fontWeight: 800, color: '#92400E', margin: '0.65rem 0 0.35rem' }}>
              २. वैकल्पिक (प्रतीक्षा) सूचीमा रहेका उम्मेदवारहरू (Alternate / Waiting List):
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', marginBottom: '0.85rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#FFFBEB' }}>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '7%' }}>वैक. क्र.</th>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '15%' }}>रोल / दर्ता नं.</th>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '24%' }}>उम्मेदवारको नाम, थर</th>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '20%' }}>ठेगाना</th>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '10%' }}>समूह</th>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '9%' }}>प्राप्ताङ्क</th>
                  <th style={{ border: '1px solid #334155', padding: '5px', width: '15%' }}>कैफियत</th>
                </tr>
              </thead>
              <tbody>
                {altCandidates.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ border: '1px solid #334155', padding: '8px', textAlign: 'center', color: '#64748B' }}>
                      कुनै वैकल्पिक उम्मेदवार सूचीकृत छैन।
                    </td>
                  </tr>
                ) : (
                  altCandidates.map((c, idx) => {
                    const d = drafts[c.id];
                    const tot = computeTotal(d) ?? c.totalScore;
                    const aRank = d?.alternateRank || c.alternateRank || idx + 1;
                    return (
                      <tr key={c.id}>
                        <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center' }}>{toNep(aRank)}</td>
                        <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center' }}>{c.admitCardRollNo || c.applicationNo || '-'}</td>
                        <td style={{ border: '1px solid #334155', padding: '5px', fontWeight: 700 }}>{c.fullNameNp}</td>
                        <td style={{ border: '1px solid #334155', padding: '5px' }}>{c.permanentAddress || '-'}</td>
                        <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center' }}>{c.inclusiveCategories || 'खुला'}</td>
                        <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center', fontWeight: 700 }}>{tot != null ? toNep(tot) : '-'}</td>
                        <td style={{ border: '1px solid #334155', padding: '5px' }}>{d?.selectionRemarks || c.selectionRemarks || `वैकल्पिक नं. ${toNep(aRank)}`}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            <div style={{ fontSize: '0.8rem', backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '6px', padding: '7px 10px', marginBottom: '1.1rem' }}>
              <strong>पुनश्च / निर्देशन (म्याद: {toNep(joiningDeadlineDays)} दिन):</strong> {noticeRemarks}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem', marginTop: '1.75rem', pageBreakInside: 'avoid' }}>
              {committeeMembers.map((m, idx) => (
                <div key={idx} style={{ textAlign: 'center', fontSize: '0.8rem' }}>
                  <div style={{ borderTop: '1px solid #0F172A', marginTop: '1.75rem', paddingTop: '4px' }}>
                    <div style={{ fontWeight: 800 }}>{m.role}</div>
                    <div>{m.name || '................................'}</div>
                    <div style={{ color: '#475569', fontSize: '0.74rem' }}>{m.designation}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CentralDocumentSheet>
      </CentralPrintPreviewModal>
      {promptModal}
    </div>
  );
};

/* ──────────────────────────────────────────────────────────────────────────
 * PUBLIC-FACING TAB COMPONENT: अन्तिम नतिजा प्रकाशन तथा वैकल्पिक सूची (/recruitment)
 * Privacy-safe: shows ONLY published Main & Alternate candidates (no PII).
 * ────────────────────────────────────────────────────────────────────────── */
interface PublicResultsTabProps {
  fiscalYear: string;
  letterhead: OfficialLetterheadProps;
}

export const PublicResultsTab: React.FC<PublicResultsTabProps> = ({
  fiscalYear,
  letterhead,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [printTarget, setPrintTarget] = useState<any | null>(null);

  const { data: results = [], isLoading, refetch } = useQuery<any[]>({
    queryKey: ['recruitment-public-results'],
    queryFn: async () => {
      const res: any = await api.get('/recruitment/public/results');
      const d = res?.data ?? res;
      return Array.isArray(d) ? d : [];
    },
  });

  const filteredResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return results;
    return results.filter((r) => {
      const vacMatch =
        String(r.vacancy?.title || '').toLowerCase().includes(q) ||
        String(r.vacancy?.vacancyNo || '').toLowerCase().includes(q) ||
        String(r.decision?.decisionNo || '').toLowerCase().includes(q);
      if (vacMatch) return true;
      const candMatch = [...(r.mainCandidates || []), ...(r.alternateCandidates || [])].some(
        (c) =>
          String(c.fullNameNp || '').toLowerCase().includes(q) ||
          String(c.rollNo || '').toLowerCase().includes(q)
      );
      return candMatch;
    });
  }, [results, searchTerm]);

  const palikaName = letterhead.palikaName || 'स्थानीय तह';
  const todayBs = letterhead.dateBs || getNepalTodayBs();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', paddingBottom: '2rem' }}>
      {/* Clean Official Nepal Gov Header Banner */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #CBD5E1',
          borderTop: '4px solid #19478C',
          padding: '1.15rem 1.35rem',
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.05)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #19478C 0%, #1E3A8A 100%)',
              borderBottom: '3px solid #DC143C',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              flexShrink: 0,
            }}
          >
            <Award size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#DC143C', letterSpacing: '0.02em' }}>
              {palikaName} • एकद्वार सार्वजनिक पदपूर्ति नतिजा पोर्टल
            </div>
            <h2 style={{ margin: '2px 0 2px', fontSize: '1.12rem', fontWeight: 800, color: '#0F172A' }}>
              अन्तिम नतिजा प्रकाशन तथा वैकल्पिक उम्मेदवारसहितको छनौट निर्णय
            </h2>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569' }}>
              कर्मचारी पदपूर्ति समितिद्वारा प्रकाशित आधिकारिक मुख्य तथा वैकल्पिक योग्यताक्रम सूची
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="विज्ञापन नं., पद, नाम वा रोल नं. खोज्नुहोस्..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ ...inputStyle, width: '250px', height: '38px' }}
          />
          <a
            href="/notices"
            style={{
              padding: '0.48rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #BFDBFE',
              backgroundColor: '#EFF6FF',
              color: '#19478C',
              fontWeight: 700,
              fontSize: '0.8rem',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <Megaphone size={14} /> एकीकृत सूचना पोर्टल
          </a>
          <button
            type="button"
            onClick={() => refetch()}
            style={{ padding: '0.48rem 0.8rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 700, fontSize: '0.8rem', color: '#1E293B' }}
          >
            <RefreshCw size={14} /> ताजा
          </button>
        </div>
      </div>

      {isLoading ? (
        <div style={{ padding: '2.5rem', textAlign: 'center', backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', color: '#64748B' }}>
          प्रकाशित अन्तिम नतिजा लोड हुँदैछ...
        </div>
      ) : filteredResults.length === 0 ? (
        <div style={{ padding: '2.5rem', textAlign: 'center', backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', color: '#64748B' }}>
          <Award size={32} color="#94A3B8" style={{ marginBottom: '0.5rem' }} />
          <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#334155' }}>
            हाल कुनै प्रकाशित अन्तिम नतिजा उपलब्ध छैन।
          </div>
          <div style={{ fontSize: '0.8rem', marginTop: '4px' }}>
            परीक्षा सम्पन्न भई पदपूर्ति समितिबाट नतिजा प्रकाशित भएपछि यहाँ मुख्य र वैकल्पिक सूचीसहित स्वतः देखिनेछ।
          </div>
        </div>
      ) : (
        filteredResults.map((resItem) => {
          const vac = resItem.vacancy || {};
          const dec = resItem.decision || {};
          const mains: any[] = resItem.mainCandidates || [];
          const alts: any[] = resItem.alternateCandidates || [];

          const sharedColGroup = (
            <colgroup>
              <col style={{ width: '7%' }} />
              <col style={{ width: '17%' }} />
              <col style={{ width: '23%' }} />
              <col style={{ width: '27%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '16%' }} />
            </colgroup>
          );

          return (
            <div
              key={vac.id}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '14px',
                border: '1px solid #CBD5E1',
                overflow: 'hidden',
                boxShadow: '0 2px 12px rgba(15, 23, 42, 0.05)',
              }}
            >
              {/* Official Result Card Header Band */}
              <div
                style={{
                  backgroundColor: '#F8FAFC',
                  borderBottom: '2px solid #E2E8F0',
                  borderLeft: '5px solid #19478C',
                  padding: '1rem 1.25rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, backgroundColor: '#DCFCE7', color: '#166534', border: '1px solid #86EFAC', padding: '2px 10px', borderRadius: '999px' }}>
                      ✓ प्रकाशित अन्तिम नतिजा
                    </span>
                    <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#19478C', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', padding: '2px 9px', borderRadius: '6px' }}>
                      विज्ञापन नं.: {vac.vacancyNo || '-'}
                    </span>
                    {dec.decisionNo && (
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155', backgroundColor: '#FFFFFF', border: '1px solid #CBD5E1', padding: '2px 9px', borderRadius: '6px' }}>
                        निर्णय नं.: {dec.decisionNo}
                      </span>
                    )}
                    {dec.decisionDateBs && (
                      <span style={{ fontSize: '0.74rem', color: '#475569', fontWeight: 700 }}>
                        मिति: {toNep(dec.decisionDateBs)}
                      </span>
                    )}
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#0F172A' }}>
                    {vac.title}{' '}
                    <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#475569' }}>
                      ({vac.level || '-'} • माग पद: {toNep(vac.openingsCount || 1)} • करार म्याद: {toNep(dec.joiningDeadlineDays || 7)} दिन)
                    </span>
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setPrintTarget(resItem)}
                  style={{
                    padding: '0.52rem 1.05rem',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: '#047857',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    boxShadow: '0 2px 6px rgba(4, 120, 87, 0.22)',
                  }}
                >
                  <Printer size={15} /> आधिकारिक लेटरहेड सूचना (A4 PDF)
                </button>
              </div>

              {/* Card Body with Aligned Fixed-Width Tables */}
              <div style={{ padding: '1.1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Table 1: Main Selected */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#059669' }} />
                    <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#065F46' }}>
                      १. मुख्य छनोटमा सिफारिस भएका उम्मेदवारहरू ({toNep(mains.length)} जना)
                    </span>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', minWidth: '680px', tableLayout: 'fixed', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                      {sharedColGroup}
                      <thead>
                        <tr style={{ backgroundColor: '#ECFDF5' }}>
                          <th style={{ border: '1px solid #94A3B8', padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 800, color: '#065F46' }}>क्र.सं.</th>
                          <th style={{ border: '1px solid #94A3B8', padding: '0.55rem 0.65rem', textAlign: 'left', fontWeight: 800, color: '#065F46' }}>रोल / दर्ता नं.</th>
                          <th style={{ border: '1px solid #94A3B8', padding: '0.55rem 0.65rem', textAlign: 'left', fontWeight: 800, color: '#065F46' }}>उम्मेदवारको नाम, थर</th>
                          <th style={{ border: '1px solid #94A3B8', padding: '0.55rem 0.65rem', textAlign: 'left', fontWeight: 800, color: '#065F46' }}>स्थायी ठेगाना</th>
                          <th style={{ border: '1px solid #94A3B8', padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 800, color: '#065F46' }}>समूह</th>
                          <th style={{ border: '1px solid #94A3B8', padding: '0.55rem 0.65rem', textAlign: 'left', fontWeight: 800, color: '#065F46' }}>कैफियत</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mains.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ border: '1px solid #CBD5E1', padding: '0.75rem', textAlign: 'center', color: '#64748B' }}>
                              कुनै मुख्य उम्मेदवार सूचीकृत छैन।
                            </td>
                          </tr>
                        ) : (
                          mains.map((c, idx) => (
                            <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC' }}>
                              <td style={{ border: '1px solid #CBD5E1', padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700 }}>{toNep(idx + 1)}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '0.55rem 0.65rem', fontWeight: 700, color: '#19478C', overflowWrap: 'anywhere' }}>{c.rollNo}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '0.55rem 0.65rem', fontWeight: 800, color: '#0F172A' }}>{c.fullNameNp}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '0.55rem 0.65rem', color: '#334155', overflowWrap: 'anywhere' }}>{c.permanentAddress}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '0.55rem 0.5rem', textAlign: 'center' }}>{c.inclusiveCategories || 'खुला'}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '0.55rem 0.65rem', color: '#065F46', fontWeight: 700 }}>{c.remarks || 'मुख्य सिफारिस'}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Table 2: Alternate List (Exact Same Column Alignment) */}
                {alts.length > 0 && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#D97706' }} />
                      <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#92400E' }}>
                        २. वैकल्पिक (प्रतीक्षा) सूचीमा रहेका उम्मेदवारहरू ({toNep(alts.length)} जना)
                      </span>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', minWidth: '680px', tableLayout: 'fixed', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                        {sharedColGroup}
                        <thead>
                          <tr style={{ backgroundColor: '#FFFBEB' }}>
                            <th style={{ border: '1px solid #94A3B8', padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 800, color: '#92400E' }}>वैक. क्र.</th>
                            <th style={{ border: '1px solid #94A3B8', padding: '0.55rem 0.65rem', textAlign: 'left', fontWeight: 800, color: '#92400E' }}>रोल / दर्ता नं.</th>
                            <th style={{ border: '1px solid #94A3B8', padding: '0.55rem 0.65rem', textAlign: 'left', fontWeight: 800, color: '#92400E' }}>उम्मेदवारको नाम, थर</th>
                            <th style={{ border: '1px solid #94A3B8', padding: '0.55rem 0.65rem', textAlign: 'left', fontWeight: 800, color: '#92400E' }}>स्थायी ठेगाना</th>
                            <th style={{ border: '1px solid #94A3B8', padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 800, color: '#92400E' }}>समूह</th>
                            <th style={{ border: '1px solid #94A3B8', padding: '0.55rem 0.65rem', textAlign: 'left', fontWeight: 800, color: '#92400E' }}>कैफियत</th>
                          </tr>
                        </thead>
                        <tbody>
                          {alts.map((c, idx) => (
                            <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#FFFDF5' }}>
                              <td style={{ border: '1px solid #CBD5E1', padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 800, color: '#B45309' }}>
                                {toNep(c.alternateRank || idx + 1)}
                              </td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '0.55rem 0.65rem', fontWeight: 700, color: '#19478C', overflowWrap: 'anywhere' }}>{c.rollNo}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '0.55rem 0.65rem', fontWeight: 800, color: '#0F172A' }}>{c.fullNameNp}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '0.55rem 0.65rem', color: '#334155', overflowWrap: 'anywhere' }}>{c.permanentAddress}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '0.55rem 0.5rem', textAlign: 'center' }}>{c.inclusiveCategories || 'खुला'}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '0.55rem 0.65rem', color: '#92400E', fontWeight: 700 }}>
                                {c.remarks || `वैकल्पिक नं. ${toNep(c.alternateRank || idx + 1)}`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {dec.noticeRemarks && (
                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      borderLeft: '4px solid #19478C',
                      borderRadius: '8px',
                      padding: '0.7rem 0.95rem',
                      fontSize: '0.81rem',
                      color: '#1E293B',
                      lineHeight: 1.6,
                    }}
                  >
                    <strong style={{ color: '#19478C' }}>सूचना / निर्देशन (म्याद: {toNep(dec.joiningDeadlineDays || 7)} दिन):</strong>{' '}
                    {dec.noticeRemarks}
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}

      {/* OFFICIAL LETTERHEAD PRINT PREVIEW FOR CITIZENS */}
      <CentralPrintPreviewModal
        isOpen={Boolean(printTarget)}
        onClose={() => setPrintTarget(null)}
        title={`अन्तिम नतिजा तथा छनौट निर्णय — ${printTarget?.vacancy?.title || ''} (आधिकारिक लेटरहेड A4)`}
        targetElementId="printable-public-selection-result-sheet"
      >
        {printTarget && (
          <CentralDocumentSheet
            id="printable-public-selection-result-sheet"
            palikaName={palikaName}
            palikaNameEn={letterhead.palikaNameEn}
            localGovType={letterhead.localGovType}
            officeTitle={letterhead.officeTitle}
            location={letterhead.location}
            provinceCountry={letterhead.provinceCountry}
            establishedYear={letterhead.establishedYear}
            activeFiscalYear={letterhead.activeFiscalYear || fiscalYear}
            patraSankhya={letterhead.activeFiscalYear || fiscalYear}
            chalaniNo={printTarget.decision?.decisionNo || printTarget.vacancy?.vacancyNo || '-'}
            branchTitle="कर्मचारी पदपूर्ति तथा छनौट समिति"
            documentTitle="अन्तिम नतिजा प्रकाशन तथा वैकल्पिक उम्मेदवारसहितको छनौट निर्णय"
            slogan={letterhead.slogan}
            website={letterhead.website}
            email={letterhead.email}
            phone={letterhead.phone}
            logoUrl={letterhead.logoUrl}
            emblemUrl={letterhead.emblemUrl}
            dateBs={toNep(printTarget.decision?.decisionDateBs || todayBs)}
            dateAd={letterhead.dateAd}
            showWatermark={true}
            showFooter={true}
          >
            <div style={{ padding: '0.4rem 0.25rem', fontSize: '0.86rem', lineHeight: 1.6, color: '#0F172A' }}>
              <p style={{ textAlign: 'justify', margin: '0 0 0.75rem' }}>
                यस कार्यालयको विज्ञापन नं. <strong>{printTarget.vacancy?.vacancyNo || '-'}</strong>, पद <strong>{printTarget.vacancy?.title || '-'}</strong> ({printTarget.vacancy?.level || '-'}, {printTarget.vacancy?.employmentType || 'करार सेवा'}, माग पद संख्या: <strong>{toNep(printTarget.vacancy?.openingsCount || 1)}</strong>) का लागि सञ्चालन गरिएको परीक्षाको योग्यताक्रमका आधारमा पदपूर्ति समितिको मिति <strong>{toNep(printTarget.decision?.decisionDateBs || todayBs)}</strong> को निर्णयअनुसार देहायबमोजिमका मुख्य तथा वैकल्पिक उम्मेदवारहरूलाई सेवा करार नियुक्तिका लागि सिफारिस गरिएको व्यहोरा सम्बन्धित सबैको जानकारीका लागि प्रकाशित गरिएको छ।
              </p>

              <div style={{ fontWeight: 800, color: '#1E3A8A', margin: '0.65rem 0 0.35rem' }}>
                १. मुख्य छनोटमा सिफारिस भएका उम्मेदवारहरू (Main Selected List):
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', marginBottom: '0.85rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F1F5F9' }}>
                    <th style={{ border: '1px solid #334155', padding: '5px', width: '8%' }}>क्र.सं.</th>
                    <th style={{ border: '1px solid #334155', padding: '5px', width: '16%' }}>रोल / दर्ता नं.</th>
                    <th style={{ border: '1px solid #334155', padding: '5px', width: '26%' }}>उम्मेदवारको नाम, थर</th>
                    <th style={{ border: '1px solid #334155', padding: '5px', width: '22%' }}>ठेगाना</th>
                    <th style={{ border: '1px solid #334155', padding: '5px', width: '12%' }}>समूह</th>
                    <th style={{ border: '1px solid #334155', padding: '5px', width: '16%' }}>कैफियत</th>
                  </tr>
                </thead>
                <tbody>
                  {(printTarget.mainCandidates || []).map((c: any, idx: number) => (
                    <tr key={idx}>
                      <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center' }}>{toNep(idx + 1)}</td>
                      <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center' }}>{c.rollNo}</td>
                      <td style={{ border: '1px solid #334155', padding: '5px', fontWeight: 700 }}>{c.fullNameNp}</td>
                      <td style={{ border: '1px solid #334155', padding: '5px' }}>{c.permanentAddress}</td>
                      <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center' }}>{c.inclusiveCategories || 'खुला'}</td>
                      <td style={{ border: '1px solid #334155', padding: '5px' }}>{c.remarks || 'मुख्य सिफारिस'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {(printTarget.alternateCandidates || []).length > 0 && (
                <>
                  <div style={{ fontWeight: 800, color: '#92400E', margin: '0.65rem 0 0.35rem' }}>
                    २. वैकल्पिक (प्रतीक्षा) सूचीमा रहेका उम्मेदवारहरू (Alternate / Waiting List):
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', marginBottom: '0.85rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FFFBEB' }}>
                        <th style={{ border: '1px solid #334155', padding: '5px', width: '8%' }}>वैक. क्र.</th>
                        <th style={{ border: '1px solid #334155', padding: '5px', width: '16%' }}>रोल / दर्ता नं.</th>
                        <th style={{ border: '1px solid #334155', padding: '5px', width: '26%' }}>उम्मेदवारको नाम, थर</th>
                        <th style={{ border: '1px solid #334155', padding: '5px', width: '22%' }}>ठेगाना</th>
                        <th style={{ border: '1px solid #334155', padding: '5px', width: '12%' }}>समूह</th>
                        <th style={{ border: '1px solid #334155', padding: '5px', width: '16%' }}>कैफियत</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(printTarget.alternateCandidates || []).map((c: any, idx: number) => (
                        <tr key={idx}>
                          <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center' }}>{toNep(c.alternateRank || idx + 1)}</td>
                          <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center' }}>{c.rollNo}</td>
                          <td style={{ border: '1px solid #334155', padding: '5px', fontWeight: 700 }}>{c.fullNameNp}</td>
                          <td style={{ border: '1px solid #334155', padding: '5px' }}>{c.permanentAddress}</td>
                          <td style={{ border: '1px solid #334155', padding: '5px', textAlign: 'center' }}>{c.inclusiveCategories || 'खुला'}</td>
                          <td style={{ border: '1px solid #334155', padding: '5px' }}>{c.remarks || `वैकल्पिक नं. ${toNep(c.alternateRank || idx + 1)}`}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}

              {printTarget.decision?.noticeRemarks && (
                <div style={{ fontSize: '0.8rem', backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '6px', padding: '7px 10px', marginBottom: '1.1rem' }}>
                  <strong>पुनश्च / निर्देशन (म्याद: {toNep(printTarget.decision?.joiningDeadlineDays || 7)} दिन):</strong> {printTarget.decision.noticeRemarks}
                </div>
              )}

              {(printTarget.decision?.committeeMembers || []).length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem', marginTop: '1.75rem', pageBreakInside: 'avoid' }}>
                  {(printTarget.decision.committeeMembers || []).map((m: any, idx: number) => (
                    <div key={idx} style={{ textAlign: 'center', fontSize: '0.8rem' }}>
                      <div style={{ borderTop: '1px solid #0F172A', marginTop: '1.75rem', paddingTop: '4px' }}>
                        <div style={{ fontWeight: 800 }}>{m.role}</div>
                        <div>{m.name || '................................'}</div>
                        <div style={{ color: '#475569', fontSize: '0.74rem' }}>{m.designation}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CentralDocumentSheet>
        )}
      </CentralPrintPreviewModal>
    </div>
  );
};

import React from 'react';
import { X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  METHOD_LABELS,
  inputStyle,
  labelStyle,
  type ProcurementPlanFormState,
} from '../procurementPlanHelpers';

interface ProcurementPlanModalProps {
  editingId: string | null;
  form: ProcurementPlanFormState;
  setForm: React.Dispatch<React.SetStateAction<ProcurementPlanFormState>>;
  branches: string[];
  sourceOptions: string[];
  isPending: boolean;
  onSave: () => void;
  onClose: () => void;
}

/** Add / Edit modal for Annual Procurement Plan entries (PPR 2064 Rule 8 + e-GP). */
export const ProcurementPlanModal: React.FC<ProcurementPlanModalProps> = ({
  editingId,
  form,
  setForm,
  branches,
  sourceOptions,
  isPending,
  onSave,
  onClose,
}) => {
  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.58)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1350, padding: '1rem' }}>
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '760px', padding: '1.35rem', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.6rem' }}>
          <h3 style={{ margin: 0, fontWeight: 800, color: '#19478C' }}>
            {editingId ? 'वार्षिक खरिद योजना सम्पादन गर्नुहोस्' : 'नयाँ वार्षिक खरिद योजना थप्नुहोस्'}
          </h3>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.7rem' }}>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={labelStyle}>खरिद / कार्यको नाम तथा विवरण *</label>
            <input type="text" value={form.programTitle} onChange={(e) => setForm({ ...form, programTitle: e.target.value })} style={inputStyle} placeholder="उदा: सडक कालोपत्रे / औषधि खरिद / स्मार्ट बोर्ड जडान..." />
          </div>

          <div>
            <label style={labelStyle}>जिम्मेवार शाखा / इकाई *</label>
            <select value={form.branchName} onChange={(e) => setForm({ ...form, branchName: e.target.value })} style={inputStyle}>
              {branches.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>खर्च शीर्षक नं.</label>
            <input type="text" value={form.subHeadNo} onChange={(e) => setForm({ ...form, subHeadNo: e.target.value })} style={inputStyle} placeholder="उदा: 31151, 22311, 22411" />
          </div>
          <div>
            <label style={labelStyle}>खरिदको प्रकार</label>
            <select value={form.procurementCategory} onChange={(e) => setForm({ ...form, procurementCategory: e.target.value })} style={inputStyle}>
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>

          <div>
            <label style={labelStyle}>अनुमानित लागत (रु.) *</label>
            <input type="number" min="0" value={form.annualBudgetNpr} onChange={(e) => setForm({ ...form, annualBudgetNpr: Number(e.target.value || 0) })} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>खरिद विधि (PPR 2064)</label>
            <select value={form.procurementMethod} onChange={(e) => setForm({ ...form, procurementMethod: e.target.value })} style={inputStyle}>
              {Object.entries(METHOD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>प्याकेज नं. (Contract ID)</label>
            <input type="text" value={form.packageNo} onChange={(e) => setForm({ ...form, packageNo: e.target.value })} style={inputStyle} placeholder="उदा: MUN/W/NCB/2083-84/01" />
          </div>

          <div style={{ gridColumn: '1 / -1', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '8px', padding: '0.6rem 0.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '0.8rem', fontWeight: 800, color: '#1E40AF', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.isEgp}
                onChange={(e) => setForm({ ...form, isEgp: e.target.checked, ...(e.target.checked ? { procurementInclusion: 'included' } : {}) })}
              />
              विद्युतीय खरिद प्रणाली (e-GP / bolpatra.gov.np) बाट खरिद गरिने (जतिसुकै रकम भए पनि APP मा अनिवार्य समावेश)
            </label>
            <select value={form.procurementInclusion} onChange={(e) => setForm({ ...form, procurementInclusion: e.target.value })} style={{ ...inputStyle, width: 'auto', fontWeight: 700 }}>
              <option value="included">खरिद योजनामा समावेश (Include)</option>
              <option value="pending_review">पुष्टि बाँकी</option>
              <option value="excluded">गैर-खरिद (Exclude)</option>
            </select>
          </div>

          <div>
            <label style={labelStyle}>बजेट स्रोत</label>
            <input type="text" list="app-source-list" value={form.sourceOfFund} onChange={(e) => setForm({ ...form, sourceOfFund: e.target.value })} style={inputStyle} />
            <datalist id="app-source-list">
              {sourceOptions.map((s) => <option key={s} value={s} />)}
            </datalist>
          </div>
          <div>
            <label style={labelStyle}>प्रक्रिया सुरु हुने त्रैमासिक</label>
            <select value={form.quarterFocus} onChange={(e) => setForm({ ...form, quarterFocus: e.target.value })} style={inputStyle}>
              <option value="Q1">पहिलो त्रैमासिक (साउन–असोज)</option>
              <option value="Q2">दोस्रो त्रैमासिक (कार्तिक–पुस)</option>
              <option value="Q3">तेस्रो त्रैमासिक (माघ–चैत्र)</option>
              <option value="Q4">चौथो त्रैमासिक (वैशाख–असार)</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>कार्यान्वयन स्थान / वडा</label>
            <input type="text" value={form.implementationLocation} onChange={(e) => setForm({ ...form, implementationLocation: e.target.value })} style={inputStyle} placeholder="उदा: वडा नं. ४ / पालिका केन्द्र" />
          </div>

          <div>
            <label style={labelStyle}>लागत अनुमान स्वीकृति मिति (वि.सं.)</label>
            <input type="text" value={form.estimateTargetDateBs} onChange={(e) => setForm({ ...form, estimateTargetDateBs: e.target.value })} style={inputStyle} placeholder="२०८३-०५-१५" />
          </div>
          <div>
            <label style={labelStyle}>बोलपत्र सूचना प्रकाशन मिति (वि.सं.)</label>
            <input type="text" value={form.tenderPublishDateBs} onChange={(e) => setForm({ ...form, tenderPublishDateBs: e.target.value })} style={inputStyle} placeholder="२०८३-०६-१०" />
          </div>
          <div>
            <label style={labelStyle}>सम्झौता लक्ष्य मिति (वि.सं.)</label>
            <input type="text" value={form.contractTargetDateBs} onChange={(e) => setForm({ ...form, contractTargetDateBs: e.target.value })} style={inputStyle} placeholder="२०८३-०८-२५" />
          </div>
          <div>
            <label style={labelStyle}>कार्य सम्पन्न मिति (वि.सं.)</label>
            <input type="text" value={form.completionTargetDateBs} onChange={(e) => setForm({ ...form, completionTargetDateBs: e.target.value })} style={inputStyle} placeholder="२०८४-०२-३०" />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={labelStyle}>कैफियत / कानुनी निर्णय आधार</label>
            <input type="text" value={form.procurementDecisionNote} onChange={(e) => setForm({ ...form, procurementDecisionNote: e.target.value })} style={inputStyle} />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', borderTop: '1px solid #E2E8F0', paddingTop: '0.7rem' }}>
          <button type="button" onClick={onClose} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>रद्द</button>
          <button
            type="button"
            disabled={isPending || !form.programTitle.trim()}
            onClick={onSave}
            style={{ padding: '0.5rem 1.25rem', borderRadius: '8px', border: 'none', backgroundColor: '#19478C', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
          >
            {editingId ? 'अद्यावधिक गर्नुहोस्' : 'सुरक्षित गर्नुहोस्'}
          </button>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { CheckCircle2, Trash2, X } from 'lucide-react';
import type {
  ActionPlanItem,
  BudgetCascadeSummary,
  ParseBudgetExcelResponse,
  ParsedBudgetExcelRow,
} from '../../../api/actionPlans';
import {
  FISCAL_MONTHS_OFFICIAL,
  NEPALI_MONTHS,
  PROCUREMENT_METHOD_LABELS,
  formatBudgetAmt,
  formatNpr,
  inputStyle,
  labelStyle,
  toNepaliNum,
} from '../actionPlanConstants';

export interface ActionPlanFormState {
  branchName: string;
  activityCode: string;
  subHeadNo: string;
  subSector: string;
  sourceOfFund: string;
  isHeading: boolean;
  programTitle: string;
  measurableUnit: string;
  annualPhysicalTarget: number;
  annualBudgetNpr: number;
  scheduleMonths: number[];
  responsiblePerson: string;
  remarks: string;
  sortOrder: number;
}

export interface ActionPlanMonthlyFormState {
  actionPlanId: string;
  branchName: string;
  monthNepali: string;
  physicalAchievedQty: number;
  physicalProgressPercent: number;
  monthlyExpenditureNpr: number;
  cumulativeExpenditureNpr: number;
  challengesFaced: string;
  correctiveActions: string;
  nextMonthPlan: string;
  submitImmediately: boolean;
}

export interface ActionPlanModalsProps {
  palikaName: string;
  selectedFY: string;
  branches: string[];
  plans: ActionPlanItem[];
  navigate: (to: string) => void;

  showCreateModal: boolean;
  setShowCreateModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingPlanId: string | null;
  setEditingPlanId: React.Dispatch<React.SetStateAction<string | null>>;
  planForm: ActionPlanFormState;
  setPlanForm: React.Dispatch<React.SetStateAction<ActionPlanFormState>>;
  createPlanMutation: { mutate: (payload: Partial<ActionPlanItem>) => void; isPending: boolean };

  showRedBookModal: boolean;
  setShowRedBookModal: React.Dispatch<React.SetStateAction<boolean>>;
  unlinkedData: { totalUnlinked?: number; items?: any[] } | undefined;
  redBookBranch: string;
  setRedBookBranch: React.Dispatch<React.SetStateAction<string>>;
  redBookMethod: string;
  setRedBookMethod: React.Dispatch<React.SetStateAction<string>>;
  redBookContractBs: string;
  setRedBookContractBs: React.Dispatch<React.SetStateAction<string>>;
  redBookQuarterFocus: string;
  setRedBookQuarterFocus: React.Dispatch<React.SetStateAction<string>>;
  selectedBudgetIds: string[];
  setSelectedBudgetIds: React.Dispatch<React.SetStateAction<string[]>>;
  fromBudgetMutation: { mutate: () => void; isPending: boolean };

  showMonthlyModal: boolean;
  setShowMonthlyModal: React.Dispatch<React.SetStateAction<boolean>>;
  monthlyForm: ActionPlanMonthlyFormState;
  setMonthlyForm: React.Dispatch<React.SetStateAction<ActionPlanMonthlyFormState>>;
  createMonthlyMutation: { mutate: () => void; isPending: boolean };

  showExcelPreviewModal: boolean;
  setShowExcelPreviewModal: React.Dispatch<React.SetStateAction<boolean>>;
  excelParseResult: ParseBudgetExcelResponse | null;
  excelPreviewRows: ParsedBudgetExcelRow[];
  setExcelPreviewRows: React.Dispatch<React.SetStateAction<ParsedBudgetExcelRow[]>>;
  excelColumnMap: Record<string, number | null>;
  setExcelColumnMap: React.Dispatch<React.SetStateAction<Record<string, number | null>>>;
  excelFileObj: File | null;
  excelAmountUnit: 'npr' | 'thousand' | 'lakh';
  setExcelAmountUnit: React.Dispatch<React.SetStateAction<'npr' | 'thousand' | 'lakh'>>;
  excelQuarterSplit: 'balanced' | 'equal';
  setExcelQuarterSplit: React.Dispatch<React.SetStateAction<'balanced' | 'equal'>>;
  excelDefaultContractBs: string;
  setExcelDefaultContractBs: React.Dispatch<React.SetStateAction<string>>;
  excelSyncRedBook: boolean;
  setExcelSyncRedBook: React.Dispatch<React.SetStateAction<boolean>>;
  excelSyncWorksToProjects: boolean;
  setExcelSyncWorksToProjects: React.Dispatch<React.SetStateAction<boolean>>;
  runExcelParse: (
    file: File,
    unit: 'npr' | 'thousand' | 'lakh',
    colMap?: Record<string, number | null>
  ) => Promise<void> | void;
  importExcelRowsMutation: { mutate: () => void; isPending: boolean };

  cascadeSummaryResult: BudgetCascadeSummary | null;
  setCascadeSummaryResult: React.Dispatch<React.SetStateAction<BudgetCascadeSummary | null>>;
}

/**
 * Lazy-loaded modals for ActionPlansPage (Create/Edit Plan, Red Book Pull,
 * Monthly Report Submission, Smart SuTRA Excel Preview, and Cascade Impact Summary).
 */
export const ActionPlanModals: React.FC<ActionPlanModalsProps> = ({
  palikaName,
  selectedFY,
  branches,
  plans,
  navigate,
  showCreateModal,
  setShowCreateModal,
  editingPlanId,
  setEditingPlanId,
  planForm,
  setPlanForm,
  createPlanMutation,
  showRedBookModal,
  setShowRedBookModal,
  unlinkedData,
  redBookBranch,
  setRedBookBranch,
  redBookMethod,
  setRedBookMethod,
  redBookContractBs,
  setRedBookContractBs,
  redBookQuarterFocus,
  setRedBookQuarterFocus,
  selectedBudgetIds,
  setSelectedBudgetIds,
  fromBudgetMutation,
  showMonthlyModal,
  setShowMonthlyModal,
  monthlyForm,
  setMonthlyForm,
  createMonthlyMutation,
  showExcelPreviewModal,
  setShowExcelPreviewModal,
  excelParseResult,
  excelPreviewRows,
  setExcelPreviewRows,
  excelColumnMap,
  setExcelColumnMap,
  excelFileObj,
  excelAmountUnit,
  setExcelAmountUnit,
  excelQuarterSplit,
  setExcelQuarterSplit,
  excelDefaultContractBs,
  setExcelDefaultContractBs,
  excelSyncRedBook,
  setExcelSyncRedBook,
  excelSyncWorksToProjects,
  setExcelSyncWorksToProjects,
  runExcelParse,
  importExcelRowsMutation,
  cascadeSummaryResult,
  setCascadeSummaryResult,
}) => {
  return (
    <>
      {/* MODAL: CREATE / EDIT ACTION PLAN (Official 12-Month Work Plan Format) */}
      {showCreateModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '660px', padding: '1.35rem', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.9rem', borderTop: '4px solid #2460B9' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: '#0F172A' }}>
                {editingPlanId ? 'वार्षिक कार्ययोजना क्रियाकलाप सम्पादन' : 'नयाँ क्रियाकलाप / शीर्षक थप्नुहोस्'}
              </h3>
              <button type="button" onClick={() => { setShowCreateModal(false); setEditingPlanId(null); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569' }}><X size={20} /></button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
              <div>
                <label style={labelStyle}>जिम्मेवार शाखा / जिम्मेवारी (कसले गर्ने ?) *</label>
                <select
                  value={planForm.branchName}
                  onChange={(e) => setPlanForm({ ...planForm, branchName: e.target.value, responsiblePerson: e.target.value })}
                  style={inputStyle}
                >
                  {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>क्र.सं. (उदा: (क), १, १.१, २.१)</label>
                <input type="text" placeholder="उदा: १.१" value={planForm.activityCode} onChange={(e) => setPlanForm({ ...planForm, activityCode: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '6px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 700, color: '#19478C', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={planForm.isHeading}
                    onChange={(e) => setPlanForm({ ...planForm, isHeading: e.target.checked })}
                  />
                  मुख्य शीर्षक / समूह हरफ हो
                </label>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>क्रियाकलाप / कार्यक्रमको नाम *</label>
                <input
                  type="text"
                  placeholder="उदा: उद्यम विकास समिति बैठक, घरधुरी सर्वेक्षण (फारम ए)..."
                  value={planForm.programTitle}
                  onChange={(e) => setPlanForm({ ...planForm, programTitle: e.target.value })}
                  style={inputStyle}
                />
              </div>

              {!planForm.isHeading && (
                <>
                  <div>
                    <label style={labelStyle}>इकाइ (उदा: जना, वटा, पटक)</label>
                    <input
                      type="text"
                      list="action-plan-units"
                      value={planForm.measurableUnit}
                      onChange={(e) => setPlanForm({ ...planForm, measurableUnit: e.target.value })}
                      style={inputStyle}
                    />
                    <datalist id="action-plan-units">
                      <option value="जना" />
                      <option value="वटा" />
                      <option value="पटक" />
                      <option value="समूह" />
                      <option value="थान" />
                      <option value="कि.मि." />
                      <option value="प्रतिवेदन" />
                    </datalist>
                  </div>
                  <div>
                    <label style={labelStyle}>लक्ष्य (परिमाण)</label>
                    <input type="number" min="0" value={planForm.annualPhysicalTarget} onChange={(e) => setPlanForm({ ...planForm, annualPhysicalTarget: Number(e.target.value) })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>विनियोजित बजेट (रु.)</label>
                    <input type="number" min="0" value={planForm.annualBudgetNpr} onChange={(e) => setPlanForm({ ...planForm, annualBudgetNpr: Number(e.target.value) })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>खर्च शीर्षक नं.</label>
                    <input type="text" placeholder="उदा: ३११५१, २२५२२" value={planForm.subHeadNo} onChange={(e) => setPlanForm({ ...planForm, subHeadNo: e.target.value })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>उप क्षेत्र</label>
                    <input type="text" placeholder="उदा: यातयात पूर्वाधार, स्वास्थ्य" value={planForm.subSector} onChange={(e) => setPlanForm({ ...planForm, subSector: e.target.value })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>बजेट स्रोत</label>
                    <input type="text" list="budget-source-suggestions" placeholder="उदा: नेपाल सरकार - समानिकरण अनुदान" value={planForm.sourceOfFund} onChange={(e) => setPlanForm({ ...planForm, sourceOfFund: e.target.value })} style={inputStyle} />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>समय तालिका (१२ महिना — सम्पन्न हुने महिनाहरूमा क्लिक गर्नुहोस्)</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: '6px' }}>
                      {FISCAL_MONTHS_OFFICIAL.map((m) => {
                        const selected = planForm.scheduleMonths.includes(m.num);
                        return (
                          <button
                            key={m.num}
                            type="button"
                            onClick={() =>
                              setPlanForm((prev) => ({
                                ...prev,
                                scheduleMonths: prev.scheduleMonths.includes(m.num)
                                  ? prev.scheduleMonths.filter((x) => x !== m.num)
                                  : [...prev.scheduleMonths, m.num].sort((a, b) => a - b),
                              }))
                            }
                            style={{
                              padding: '6px 4px',
                              borderRadius: '7px',
                              border: selected ? '1.5px solid #19478C' : '1px solid #CBD5E1',
                              backgroundColor: selected ? '#2460B9' : '#F8FAFC',
                              color: selected ? '#FFFFFF' : '#334155',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>कैफियत</label>
                    <input
                      type="text"
                      placeholder="ऐच्छिक टिप्पणी..."
                      value={planForm.remarks}
                      onChange={(e) => setPlanForm({ ...planForm, remarks: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                </>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', paddingTop: '0.4rem', borderTop: '1px solid #F1F5F9' }}>
              <button type="button" onClick={() => { setShowCreateModal(false); setEditingPlanId(null); }} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}>रद्द</button>
              <button
                type="button"
                disabled={createPlanMutation.isPending || !planForm.programTitle.trim()}
                onClick={() =>
                  createPlanMutation.mutate({
                    ...planForm,
                    responsiblePerson: planForm.branchName,
                    fiscalYear: selectedFY,
                    ...(!planForm.isHeading && planForm.scheduleMonths.length > 0
                      ? { syncQuartersFromSchedule: true }
                      : {}),
                  } as Partial<ActionPlanItem>)
                }
                style={{ padding: '0.5rem 1.25rem', borderRadius: '8px', border: 'none', backgroundColor: '#2460B9', color: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}
              >
                {editingPlanId ? 'अद्यावधिक गर्नुहोस्' : 'सुरक्षित गर्नुहोस्'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PULL FROM RED BOOK BUDGET */}
      {showRedBookModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '720px', padding: '1.35rem', maxHeight: '88vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>Red Book (SuTRA बजेट) बाट कार्ययोजनामा तान्नुहोस् ({unlinkedData?.totalUnlinked ?? 0})</h3>
              <button type="button" onClick={() => setShowRedBookModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.65rem' }}>
              <div>
                <label style={labelStyle}>जिम्मेवार शाखा</label>
                <select value={redBookBranch} onChange={(e) => setRedBookBranch(e.target.value)} style={inputStyle}>
                  {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>खरिद विधि</label>
                <select value={redBookMethod} onChange={(e) => setRedBookMethod(e.target.value)} style={inputStyle}>
                  {Object.entries(PROCUREMENT_METHOD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>सम्झौता मिति (वि.सं.)</label>
                <input type="text" value={redBookContractBs} onChange={(e) => setRedBookContractBs(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>त्रैमास</label>
                <select value={redBookQuarterFocus} onChange={(e) => setRedBookQuarterFocus(e.target.value)} style={inputStyle}>
                  <option value="Q1">Q1 (साउन–असोज)</option>
                  <option value="Q2">Q2 (कार्तिक–पुस)</option>
                  <option value="Q3">Q3 (माघ–चैत)</option>
                  <option value="Q4">Q4 (बैशाख–असार)</option>
                </select>
              </div>
            </div>
            <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
              {!(unlinkedData?.items?.length) ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748B' }}>यस आ.व. मा लिङ्क गर्न बाँकी बजेट शीर्षक भेटिएन।</div>
              ) : (
                unlinkedData.items.map((b: any) => (
                  <label key={b.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.55rem 0.75rem', borderBottom: '1px solid #F1F5F9', cursor: 'pointer', fontSize: '0.8rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="checkbox"
                        checked={selectedBudgetIds.includes(String(b.id))}
                        onChange={(e) => {
                          const id = String(b.id);
                          setSelectedBudgetIds((prev) => (e.target.checked ? [...prev, id] : prev.filter((x) => x !== id)));
                        }}
                      />
                      <strong>{b.title}</strong> ({b.subHeadNo || '-'})
                    </span>
                    <span style={{ fontWeight: 700, color: '#059669' }}>{formatNpr(b.allocatedAmount)}</span>
                  </label>
                ))
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" onClick={() => setShowRedBookModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}>बन्द गर्नुहोस्</button>
              <button
                type="button"
                disabled={selectedBudgetIds.length === 0 || fromBudgetMutation.isPending}
                onClick={() => fromBudgetMutation.mutate()}
                style={{ padding: '0.5rem 1.15rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}
              >
                चयन गरिएका ({selectedBudgetIds.length}) तान्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SUBMIT MONTHLY BRANCH REPORT */}
      {showMonthlyModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '620px', padding: '1.35rem', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>शाखा मासिक प्रगति प्रतिवेदन (CAO समक्ष ७-दिने म्याद)</h3>
              <button type="button" onClick={() => setShowMonthlyModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
              <div>
                <label style={labelStyle}>जिम्मेवार शाखा*</label>
                <select value={monthlyForm.branchName} onChange={(e) => setMonthlyForm({ ...monthlyForm, branchName: e.target.value })} style={inputStyle}>
                  {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>महिना*</label>
                <select value={monthlyForm.monthNepali} onChange={(e) => setMonthlyForm({ ...monthlyForm, monthNepali: e.target.value })} style={inputStyle}>
                  {NEPALI_MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>सम्बन्धित कार्ययोजना (ऐच्छिक)</label>
                <select value={monthlyForm.actionPlanId} onChange={(e) => setMonthlyForm({ ...monthlyForm, actionPlanId: e.target.value })} style={inputStyle}>
                  <option value="">समग्र शाखा प्रगति / कुनै विशेष योजना</option>
                  {plans.map((p) => <option key={p.id} value={p.id}>{p.programTitle}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>भौतिक उपलब्धि परिमाण</label>
                <input type="number" step="any" value={monthlyForm.physicalAchievedQty} onChange={(e) => setMonthlyForm({ ...monthlyForm, physicalAchievedQty: Number(e.target.value) })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>भौतिक प्रगति (%)*</label>
                <input type="number" min="0" max="100" value={monthlyForm.physicalProgressPercent} onChange={(e) => setMonthlyForm({ ...monthlyForm, physicalProgressPercent: Number(e.target.value) })} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>यस महिनाको वित्तीय खर्च (रु.)</label>
                <input type="number" min="0" value={monthlyForm.monthlyExpenditureNpr} onChange={(e) => setMonthlyForm({ ...monthlyForm, monthlyExpenditureNpr: Number(e.target.value) })} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>समस्या तथा अवरोधहरू</label>
                <textarea rows={2} value={monthlyForm.challengesFaced} onChange={(e) => setMonthlyForm({ ...monthlyForm, challengesFaced: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>समाधानका उपाय / आगामी योजना</label>
                <textarea rows={2} value={monthlyForm.correctiveActions} onChange={(e) => setMonthlyForm({ ...monthlyForm, correctiveActions: e.target.value })} style={inputStyle} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" onClick={() => setShowMonthlyModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}>रद्द</button>
              <button
                type="button"
                disabled={createMonthlyMutation.isPending}
                onClick={() => createMonthlyMutation.mutate()}
                style={{ padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}
              >
                CAO समक्ष पेश गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SMART RED BOOK / SUTRA EXCEL PREVIEW & COLUMN MAPPER */}
      {showExcelPreviewModal && excelParseResult && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1350, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '1020px', padding: '1.35rem', maxHeight: '92vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 800, color: '#0F172A' }}>
                  Red Book / क्षेत्रगत बजेट Excel प्रिभ्यु र स्तम्भ म्यापिङ (आ.व. {selectedFY})
                </h3>
                <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                  फाइल: <strong>{excelParseResult.fileName}</strong> • ढाँचा: <code>{excelParseResult.detectedFormat}</code> • कुल हरफ: {excelParseResult.totalRawRows} • भेटिएका कार्यक्रम: <strong>{excelPreviewRows.length}</strong>
                </div>
              </div>
              <button type="button" onClick={() => setShowExcelPreviewModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            {excelParseResult.warnings.length > 0 && (
              <div style={{ padding: '0.75rem 0.9rem', borderRadius: '10px', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', fontSize: '0.82rem', fontWeight: 700 }}>
                {excelParseResult.warnings.map((w, idx) => (
                  <div key={idx}>{w}</div>
                ))}
                {excelParseResult.detectedBannerText && (
                  <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: '#7F1D1D', fontWeight: 600 }}>
                    फाइलभित्र देखिएको शीर्षक: {excelParseResult.detectedBannerText}
                  </div>
                )}
              </div>
            )}

            {/* Column Mapper & Import Options */}
            <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0F4C81' }}>
                १. फाइलका स्तम्भ (Columns) र आयात विकल्प मिलाउनुहोस्:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.55rem' }}>
                {[
                  { key: 'programCol', label: 'कार्यक्रम / योजनाको नाम*' },
                  { key: 'budgetCol', label: 'विनियोजित बजेट (रकम)*' },
                  { key: 'sectorCol', label: 'क्षेत्र (Sector)' },
                  { key: 'subHeadCol', label: 'उपशीर्षक / कोड नं.' },
                  { key: 'branchCol', label: 'शाखा' },
                  { key: 'wardCol', label: 'वडा नं.' },
                  { key: 'unitCol', label: 'मापन एकाइ' },
                  { key: 'targetCol', label: 'वार्षिक लक्ष्य परिमाण' },
                ].map((f) => (
                  <div key={f.key}>
                    <label style={labelStyle}>{f.label}</label>
                    <select
                      value={excelColumnMap[f.key] ?? ''}
                      onChange={(e) => {
                        const val = e.target.value === '' ? null : Number(e.target.value);
                        const nextMap = { ...excelColumnMap, [f.key]: val };
                        setExcelColumnMap(nextMap);
                        if (excelFileObj) {
                          runExcelParse(excelFileObj, excelAmountUnit, nextMap);
                        }
                      }}
                      style={inputStyle}
                    >
                      <option value="">-- स्वचालित / नछानिएको --</option>
                      {excelParseResult.columns.map((c) => (
                        <option key={c.index} value={c.index}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', alignItems: 'center', paddingTop: '0.35rem', borderTop: '1px solid #E2E8F0' }}>
                <div>
                  <label style={labelStyle}>रकम एकाइ</label>
                  <select
                    value={excelAmountUnit}
                    onChange={(e) => {
                      const u = e.target.value as 'npr' | 'thousand' | 'lakh';
                      setExcelAmountUnit(u);
                      if (excelFileObj) runExcelParse(excelFileObj, u, excelColumnMap);
                    }}
                    style={{ ...inputStyle, width: '165px' }}
                  >
                    <option value="npr">रु. (Exact NPR)</option>
                    <option value="thousand">हजार रु. (x १,०००)</option>
                    <option value="lakh">लाख रु. (x १,००,०००)</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>त्रैमासिक बाँडफाँट (Q1–Q4)</label>
                  <select value={excelQuarterSplit} onChange={(e) => setExcelQuarterSplit(e.target.value as 'balanced' | 'equal')} style={{ ...inputStyle, width: '215px' }}>
                    <option value="balanced">साउन–पुस केन्द्रित (15/35/35/15%)</option>
                    <option value="equal">समान त्रैमासिक (25/25/25/25%)</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>लक्ष्य सम्झौता मिति (BS)</label>
                  <input type="text" value={excelDefaultContractBs} onChange={(e) => setExcelDefaultContractBs(e.target.value)} style={{ ...inputStyle, width: '140px' }} />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#065F46', marginTop: '1rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={excelSyncRedBook} onChange={(e) => setExcelSyncRedBook(e.target.checked)} />
                  Red Book बजेट तालिका र स्रोतमा स्वतः सिङ्क गर्नुहोस्
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#0F4C81', marginTop: '1rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={excelSyncWorksToProjects} onChange={(e) => setExcelSyncWorksToProjects(e.target.checked)} />
                  निर्माण कार्य (Works) योजनाहरू /app/projects मा पनि स्वतः जोड्नुहोस्
                </label>
              </div>
            </div>

            {/* Preview Table */}
            {excelPreviewRows.length > 0 && (
              <div style={{ overflowX: 'auto', maxHeight: '300px', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
                  <thead style={{ position: 'sticky', top: 0, backgroundColor: '#F1F5F9' }}>
                    <tr>
                      <th style={{ padding: '0.45rem', textAlign: 'left' }}>क्र.सं./कोड</th>
                      <th style={{ padding: '0.45rem', textAlign: 'left' }}>कार्यक्रम / योजना</th>
                      <th style={{ padding: '0.45rem', textAlign: 'left' }}>क्षेत्र र शाखा / स्रोत</th>
                      <th style={{ padding: '0.45rem', textAlign: 'left' }}>Q1–Q4 / जोखिम</th>
                      <th style={{ padding: '0.45rem', textAlign: 'right' }}>बजेट (रु.)</th>
                      <th style={{ padding: '0.45rem', textAlign: 'center' }}>हटाउनुहोस्</th>
                    </tr>
                  </thead>
                  <tbody>
                    {excelPreviewRows.slice(0, 150).map((r, idx) => (
                      <tr key={idx} style={{ borderTop: '1px solid #E2E8F0' }}>
                        <td style={{ padding: '0.4rem' }}>{r.serialNo ? `#${r.serialNo} ` : ''}{r.subHeadNo || '-'}</td>
                        <td style={{ padding: '0.4rem', fontWeight: 700 }}>{r.programTitle}</td>
                        <td style={{ padding: '0.4rem' }}>
                          <div>{r.sector} • {r.branchName}</div>
                          {r.sourceOfFund && <div style={{ fontSize: '0.68rem', color: '#64748B' }}>{r.sourceOfFund}</div>}
                        </td>
                        <td style={{ padding: '0.4rem', fontSize: '0.69rem' }}>
                          {r.q1FinancialTarget != null ? (
                            <div>Q1: {formatNpr(r.q1FinancialTarget || 0)} • Q4: {formatNpr(r.q4FinancialTarget || 0)}</div>
                          ) : (
                            <span>स्वतः विभाजन ({r.quarterFocus})</span>
                          )}
                          {r.freezeRiskFlag && (
                            <span style={{ display: 'inline-block', marginTop: '0.15rem', padding: '0.08rem 0.35rem', borderRadius: '999px', backgroundColor: '#FEE2E2', color: '#991B1B', fontWeight: 800 }}>
                              फ्रिज जोखिम ({r.quarterFocus})
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '0.4rem', textAlign: 'right', fontWeight: 700 }}>{formatNpr(r.annualBudgetNpr)}</td>
                        <td style={{ padding: '0.4rem', textAlign: 'center' }}>
                          <button type="button" onClick={() => setExcelPreviewRows((prev) => prev.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer' }}>
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" onClick={() => setShowExcelPreviewModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}>बन्द गर्नुहोस्</button>
              <button
                type="button"
                disabled={excelPreviewRows.length === 0 || importExcelRowsMutation.isPending}
                onClick={() => importExcelRowsMutation.mutate()}
                style={{ padding: '0.5rem 1.25rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', cursor: excelPreviewRows.length === 0 ? 'not-allowed' : 'pointer', fontWeight: 700, opacity: excelPreviewRows.length === 0 ? 0.5 : 1 }}
              >
                {importExcelRowsMutation.isPending ? 'आयात हुँदैछ...' : `आ.व. ${selectedFY} मा (${excelPreviewRows.length} वटा) एकीकृत बजेटबुक सिङ्क गर्नुहोस्`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BUDGET BOOK CASCADE IMPACT SUMMARY (बजेटबुक सिङ्क प्रभाव सारांश) */}
      {cascadeSummaryResult && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1400, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', width: '100%', maxWidth: '720px', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.28)' }}>
            <div style={{ background: 'linear-gradient(135deg, #065F46 0%, #0F4C81 100%)', color: '#FFFFFF', padding: '1.15rem 1.4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                <CheckCircle2 size={24} color="#6EE7B7" />
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
                    बजेटबुक सिङ्क प्रभाव सारांश (Cascade Summary)
                  </h3>
                  <div style={{ fontSize: '0.76rem', color: '#D1FAE5', marginTop: '2px' }}>
                    {palikaName} • आर्थिक वर्ष {cascadeSummaryResult.fiscalYear} — सम्पूर्ण पालिका प्रणालीमा स्वतः प्रतिबिम्बित
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setCascadeSummaryResult(null)} style={{ background: 'rgba(255,255,255,0.16)', border: 'none', borderRadius: '8px', color: '#FFFFFF', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '1.25rem 1.4rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.7rem' }}>
                <div style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderLeft: '4px solid #1D4ED8', borderRadius: '10px', padding: '0.75rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1E40AF' }}>१. मूल बजेट शीर्षक</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>
                    {toNepaliNum(cascadeSummaryResult.totalBudgetsAffected)} वटा
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#475569' }}>
                    नयाँ: {toNepaliNum(cascadeSummaryResult.budgetsCreated)} • अपडेट: {toNepaliNum(cascadeSummaryResult.budgetsUpdated)} • स्रोत: +{toNepaliNum(cascadeSummaryResult.budgetSourcesCreated)}
                  </div>
                </div>

                <div style={{ backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderLeft: '4px solid #059669', borderRadius: '10px', padding: '0.75rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#065F46' }}>२. वार्षिक कार्ययोजना</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>
                    {toNepaliNum(cascadeSummaryResult.totalActionPlansAffected)} वटा
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#475569' }}>
                    नयाँ: {toNepaliNum(cascadeSummaryResult.actionPlansCreated)} • अपडेट: {toNepaliNum(cascadeSummaryResult.actionPlansUpdated)}
                  </div>
                </div>

                <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderLeft: '4px solid #D97706', borderRadius: '10px', padding: '0.75rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#92400E' }}>३. वार्षिक खरिद योजना</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>
                    {toNepaliNum(cascadeSummaryResult.procurementIncludedCount)} समावेश
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#475569' }}>
                    निर्माण: {toNepaliNum(cascadeSummaryResult.procurementWorksCount)} • मालसामान: {toNepaliNum(cascadeSummaryResult.procurementGoodsCount)} • सेवा: {toNepaliNum(cascadeSummaryResult.procurementServicesCount)}
                  </div>
                </div>

                <div style={{ backgroundColor: '#F5F3FF', border: '1px solid #DDD6FE', borderLeft: '4px solid #7C3AED', borderRadius: '10px', padding: '0.75rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5B21B6' }}>४. निर्माण आयोजना</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>
                    {toNepaliNum(cascadeSummaryResult.totalProjectsAffected)} वटा
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#475569' }}>
                    नयाँ: {toNepaliNum(cascadeSummaryResult.projectsCreated)} • अपडेट: {toNepaliNum(cascadeSummaryResult.projectsUpdated)}
                  </div>
                </div>
              </div>

              <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ fontSize: '0.82rem', color: '#334155', fontWeight: 700 }}>
                  आ.व. {cascadeSummaryResult.fiscalYear} को कुल विनियोजित बजेट (SSOT):
                </div>
                <div style={{ fontSize: '1.08rem', fontWeight: 900, color: '#047857' }}>
                  रु. {formatBudgetAmt(cascadeSummaryResult.totalAllocatedBudgetNpr)}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.35rem', borderTop: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => { setCascadeSummaryResult(null); navigate('/app/projects'); }} style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: '1px solid #C4B5FD', backgroundColor: '#F5F3FF', color: '#5B21B6', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                    योजना सम्झौता हेर्नुहोस् →
                  </button>
                  <button type="button" onClick={() => { setCascadeSummaryResult(null); navigate('/app'); }} style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: '1px solid #BFDBFE', backgroundColor: '#EFF6FF', color: '#1E40AF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                    ड्यासबोर्ड हेर्नुहोस् →
                  </button>
                  <button type="button" onClick={() => { setCascadeSummaryResult(null); navigate('/budget'); }} style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: '1px solid #A7F3D0', backgroundColor: '#ECFDF5', color: '#065F46', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                    सार्वजनिक बजेट ट्र्याकर →
                  </button>
                </div>
                <button type="button" onClick={() => setCascadeSummaryResult(null)} style={{ padding: '0.48rem 1.15rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
                  ठीक छ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

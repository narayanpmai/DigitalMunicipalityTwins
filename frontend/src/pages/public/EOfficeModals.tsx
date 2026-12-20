import React, { useEffect } from 'react';
import { CheckCircle2, Printer, Send, X } from 'lucide-react';
import {
  TIPPANI_STATUS_LABELS,
  stripHtml,
  type BranchDirItem,
  type EOfficeFileItem,
  type EmpDirItem,
  type Tippani,
} from './eofficeTypes';

interface EOfficeModalsProps {
  palikaName: string;
  files: EOfficeFileItem[];
  branches: BranchDirItem[];
  employees: EmpDirItem[];
  submitting: boolean;
  getBranchDefaultRecipient: (branchName: string, emps: EmpDirItem[], branchList: BranchDirItem[]) => string;
  showDispatchModal: boolean;
  setShowDispatchModal: (v: boolean) => void;
  createFileInline: boolean;
  setCreateFileInline: (v: boolean) => void;
  dispatchForm: {
    file_id: string;
    from_branch: string;
    from_employee_id: string;
    to_branch: string;
    to_employee_id: string;
    action_requested: string;
    remarks: string;
  };
  setDispatchForm: React.Dispatch<React.SetStateAction<EOfficeModalsProps['dispatchForm']>>;
  newFileForm: {
    file_no: string;
    subject: string;
    classification: string;
    created_by_branch: string;
    current_owner_id: string;
  };
  setNewFileForm: React.Dispatch<React.SetStateAction<EOfficeModalsProps['newFileForm']>>;
  onSubmitMovement: (e: React.FormEvent) => void;
  showNewFileModal: boolean;
  setShowNewFileModal: (v: boolean) => void;
  onSubmitNewFile: (e: React.FormEvent) => void;
  showVerifyModal: any | null;
  setShowVerifyModal: (v: any | null) => void;
  showTippaniModal: boolean;
  setShowTippaniModal: (v: boolean) => void;
  tippaniForm: {
    file_id: string;
    subject: string;
    content_text: string;
    initiated_by: string;
  };
  setTippaniForm: React.Dispatch<React.SetStateAction<EOfficeModalsProps['tippaniForm']>>;
  onSubmitTippani: (e: React.FormEvent) => void;
  printTippani: Tippani | null;
  setPrintTippani: (t: Tippani | null) => void;
  printQrUrl: string;
}

export const EOfficeModals: React.FC<EOfficeModalsProps> = ({
  palikaName,
  files,
  branches,
  employees,
  submitting,
  getBranchDefaultRecipient,
  showDispatchModal,
  setShowDispatchModal,
  createFileInline,
  setCreateFileInline,
  dispatchForm,
  setDispatchForm,
  newFileForm,
  setNewFileForm,
  onSubmitMovement,
  showNewFileModal,
  setShowNewFileModal,
  onSubmitNewFile,
  showVerifyModal,
  setShowVerifyModal,
  showTippaniModal,
  setShowTippaniModal,
  tippaniForm,
  setTippaniForm,
  onSubmitTippani,
  printTippani,
  setPrintTippani,
  printQrUrl,
}) => {
  const hasAnyModal =
    showDispatchModal || showNewFileModal || Boolean(showVerifyModal) || showTippaniModal || Boolean(printTippani);

  useEffect(() => {
    if (!hasAnyModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (printTippani) setPrintTippani(null);
      else if (showVerifyModal) setShowVerifyModal(null);
      else if (showTippaniModal) setShowTippaniModal(false);
      else if (showNewFileModal) setShowNewFileModal(false);
      else if (showDispatchModal) setShowDispatchModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasAnyModal, printTippani, showVerifyModal, showTippaniModal, showNewFileModal, showDispatchModal]);

  return (
    <>
      {showDispatchModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
            backdropFilter: 'blur(3px)',
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '660px',
              width: '100%',
              maxHeight: '92vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)',
              border: '1px solid #E2E8F0',
            }}
          >
            <div
              style={{
                padding: '16px 22px',
                background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
                borderBottom: '3px solid #DC143C',
                color: '#FFFFFF',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Send size={18} /> नयाँ फाइल चालचलन / पेश गर्नुहोस् (Forward File)
                </h3>
                <div style={{ fontSize: '12px', color: '#DBEAFE', marginTop: '2px' }}>
                  सम्बन्धित वास्तविक शाखा तथा शाखा प्रमुखतर्फ फाइल पठाउनुहोस्
                </div>
              </div>
              <button
                type="button"
                aria-label="बन्द गर्नुहोस्"
                onClick={() => setShowDispatchModal(false)}
                style={{
                  background: 'rgba(255,255,255,0.18)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={onSubmitMovement} style={{ padding: '20px 24px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>फाइल छनोट गर्नुहोस् *</label>
                  <button
                    type="button"
                    onClick={() => setCreateFileInline(!createFileInline)}
                    style={{
                      background: '#EFF6FF',
                      border: '1px solid #BFDBFE',
                      borderRadius: '6px',
                      padding: '3px 9px',
                      color: '#19478C',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {createFileInline ? '← अवस्थित फाइलबाट छान्नुहोस्' : '+ नयाँ डिजिटल फाइल खोली पठाउनुहोस्'}
                  </button>
                </div>

                {!createFileInline ? (
                  <select
                    required
                    value={dispatchForm.file_id}
                    onChange={(e) => {
                      const selFile = files.find((f) => f.id === e.target.value);
                      setDispatchForm({
                        ...dispatchForm,
                        file_id: e.target.value,
                        from_branch: selFile?.current_branch || selFile?.created_by_branch || dispatchForm.from_branch,
                      });
                    }}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      background: '#FFFFFF',
                      color: '#0F172A',
                      fontSize: '13.5px',
                      fontWeight: 600,
                    }}
                  >
                    {files.length === 0 ? (
                      <option value="">कुनै फाइल खोलिएको छैन — माथि &apos;+ नयाँ डिजिटल फाइल&apos; थिच्नुहोस्</option>
                    ) : (
                      files.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.file_no} — {f.subject} [{f.current_branch || f.created_by_branch || 'शाखा'}]
                        </option>
                      ))
                    )}
                  </select>
                ) : (
                  <div
                    style={{
                      background: '#F8FAFC',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      display: 'grid',
                      gridTemplateColumns: '1fr 2fr',
                      gap: '10px',
                    }}
                  >
                    <input
                      type="text"
                      required
                      placeholder="फाइल नं. (उदा: FILE-2083-001)"
                      value={newFileForm.file_no}
                      onChange={(e) => setNewFileForm({ ...newFileForm, file_no: e.target.value })}
                      style={{ padding: '8px 10px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '13px', color: '#0F172A' }}
                    />
                    <input
                      type="text"
                      required
                      placeholder="नयाँ फाइलको विषय (उदा: सडक स्तरोन्नति फाइल) *"
                      value={newFileForm.subject}
                      onChange={(e) => setNewFileForm({ ...newFileForm, subject: e.target.value })}
                      style={{ padding: '8px 10px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '13px', color: '#0F172A' }}
                    />
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '15px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>
                    पठाउने शाखा / कार्यालय
                  </label>
                  <select
                    value={dispatchForm.from_branch}
                    onChange={(e) => {
                      const bName = e.target.value;
                      setDispatchForm({
                        ...dispatchForm,
                        from_branch: bName,
                        from_employee_id: getBranchDefaultRecipient(bName, employees, branches) || dispatchForm.from_employee_id,
                      });
                    }}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A', fontSize: '13px', fontWeight: 600 }}
                  >
                    <option value="">-- पठाउने शाखा --</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>
                    पठाउने फाँट / अधिकृत
                  </label>
                  <select
                    value={dispatchForm.from_employee_id}
                    onChange={(e) => setDispatchForm({ ...dispatchForm, from_employee_id: e.target.value })}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A', fontSize: '13px' }}
                  >
                    {dispatchForm.from_employee_id && !employees.some((emp) => emp.label === dispatchForm.from_employee_id) && (
                      <option value={dispatchForm.from_employee_id}>{dispatchForm.from_employee_id}</option>
                    )}
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.label}>
                        {emp.isDepartmentHead ? '★ ' : ''}
                        {emp.fullName} ({emp.designation || 'कर्मचारी'} — {emp.department})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '12px',
                  marginBottom: '15px',
                  background: '#EFF6FF',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid #BFDBFE',
                }}
              >
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#19478C', marginBottom: '5px' }}>
                    हस्तान्तरण गरिने वास्तविक शाखा *
                  </label>
                  <select
                    required
                    value={dispatchForm.to_branch}
                    onChange={(e) => {
                      const targetBranch = e.target.value;
                      setDispatchForm({
                        ...dispatchForm,
                        to_branch: targetBranch,
                        to_employee_id: getBranchDefaultRecipient(targetBranch, employees, branches),
                      });
                    }}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1.5px solid #93C5FD', background: '#FFFFFF', color: '#0F172A', fontSize: '13px', fontWeight: 700 }}
                  >
                    <option value="">-- लक्ष्य शाखा छान्नुहोस् --</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                        {b.headEmployeeName ? ` (प्रमुख: ${b.headEmployeeName})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#19478C', marginBottom: '5px' }}>
                    प्राप्त गर्ने अधिकृत / शाखा प्रमुख *
                  </label>
                  <select
                    required
                    value={dispatchForm.to_employee_id}
                    onChange={(e) => setDispatchForm({ ...dispatchForm, to_employee_id: e.target.value })}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1.5px solid #93C5FD', background: '#FFFFFF', color: '#0F172A', fontSize: '13px', fontWeight: 600 }}
                  >
                    <option value="">-- अधिकृत छान्नुहोस् --</option>
                    {dispatchForm.to_employee_id && !employees.some((emp) => emp.label === dispatchForm.to_employee_id) && (
                      <option value={dispatchForm.to_employee_id}>{dispatchForm.to_employee_id}</option>
                    )}
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.label}>
                        {emp.isDepartmentHead ? '★ [शाखा प्रमुख] ' : ''}
                        {emp.fullName} — {emp.designation} ({emp.department})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '6px' }}>
                  अनुरोध कार्य (Action Requested)
                </label>
                <select
                  value={dispatchForm.action_requested}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, action_requested: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A', fontSize: '13px', fontWeight: 600 }}
                >
                  <option value="निर्णय/स्वीकृतिका लागि पेश (Final Approval)">निर्णय/स्वीकृतिका लागि पेश (Final Approval)</option>
                  <option value="राय/प्रतिक्रिया तथा टिप्पणीका लागि (Review)">राय/प्रतिक्रिया तथा टिप्पणीका लागि (Review)</option>
                  <option value="कारबाही तथा कार्यान्वयनका लागि (For Action)">कारबाही तथा कार्यान्वयनका लागि (For Action)</option>
                  <option value="आर्थिक/बजेट सहमतिका लागि (Financial Consent)">आर्थिक/बजेट सहमतिका लागि (Financial Consent)</option>
                  <option value="जानकारी तथा अभिलेखका लागि (FYI)">जानकारी तथा अभिलेखका लागि (FYI)</option>
                </select>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '6px' }}>
                  कैफियत / राय / निर्देशन
                </label>
                <textarea
                  rows={3}
                  value={dispatchForm.remarks}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, remarks: e.target.value })}
                  placeholder="टिप्पणी राय वा फाइल चालचलन सम्बन्धमा व्यहोरा..."
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid #E2E8F0', paddingTop: '14px' }}>
                <button
                  type="button"
                  onClick={() => setShowDispatchModal(false)}
                  style={{ padding: '9px 16px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#F8FAFC', color: '#334155', fontWeight: 700, cursor: 'pointer' }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '9px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    opacity: submitting ? 0.7 : 1,
                    boxShadow: '0 4px 10px rgba(36, 96, 185, 0.25)',
                  }}
                >
                  {submitting ? 'पठाउँदैछ...' : 'हस्तान्तरण गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showNewFileModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
            backdropFilter: 'blur(3px)',
          }}
        >
          <div style={{ background: '#FFFFFF', borderRadius: '16px', maxWidth: '560px', width: '100%', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)' }}>
            <div style={{ padding: '15px 22px', background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)', borderBottom: '3px solid #DC143C', color: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>नयाँ डिजिटल फाइल खोल्नुहोस्</h3>
              <button
                type="button"
                aria-label="बन्द गर्नुहोस्"
                onClick={() => setShowNewFileModal(false)}
                style={{ background: 'rgba(255,255,255,0.18)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', color: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={17} />
              </button>
            </div>
            <form onSubmit={onSubmitNewFile} style={{ padding: '20px 24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>फाइल नं. *</label>
                  <input
                    type="text"
                    required
                    value={newFileForm.file_no}
                    onChange={(e) => setNewFileForm({ ...newFileForm, file_no: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>वर्गीकरण</label>
                  <select
                    value={newFileForm.classification}
                    onChange={(e) => setNewFileForm({ ...newFileForm, classification: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A' }}
                  >
                    <option value="General">सामान्य (General)</option>
                    <option value="Urgent">जरुरी (Urgent)</option>
                    <option value="Confidential">गोप्य (Confidential)</option>
                  </select>
                </div>
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>फाइलको विषय *</label>
                <input
                  type="text"
                  required
                  placeholder="उदाहरण: खानेपानी आयोजना सम्झौता तथा भुक्तानी"
                  value={newFileForm.subject}
                  onChange={(e) => setNewFileForm({ ...newFileForm, subject: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A', boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>सुरु गर्ने वास्तविक शाखा *</label>
                <select
                  required
                  value={newFileForm.created_by_branch}
                  onChange={(e) => {
                    const bName = e.target.value;
                    setNewFileForm({
                      ...newFileForm,
                      created_by_branch: bName,
                      current_owner_id: getBranchDefaultRecipient(bName, employees, branches) || newFileForm.current_owner_id,
                    });
                  }}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A' }}
                >
                  <option value="">-- शाखा छान्नुहोस् --</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>जिम्मेवार अधिकृत / शाखा प्रमुख</label>
                <select
                  value={newFileForm.current_owner_id}
                  onChange={(e) => setNewFileForm({ ...newFileForm, current_owner_id: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A' }}
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.label}>
                      {emp.isDepartmentHead ? '★ ' : ''}
                      {emp.fullName} ({emp.designation})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid #E2E8F0', paddingTop: '14px' }}>
                <button
                  type="button"
                  onClick={() => setShowNewFileModal(false)}
                  style={{ padding: '9px 16px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#F8FAFC', color: '#334155', fontWeight: 700, cursor: 'pointer' }}
                >
                  रद्द
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#2460B9',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting ? 'सुरक्षित हुँदैछ...' : 'फाइल सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showVerifyModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div style={{ background: '#fff', borderRadius: '16px', maxWidth: '560px', width: '100%', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '50%',
                  background: '#ecfdf5',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 10px',
                }}
              >
                <CheckCircle2 size={32} />
              </div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
                डिजिटल हस्ताक्षर प्रमाणीकरण सफल
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#059669', fontWeight: 600 }}>
                {showVerifyModal.message}
              </p>
            </div>

            <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '16px', marginBottom: '18px' }}>
              <div style={{ fontSize: '13px', marginBottom: '8px' }}>
                <span style={{ color: '#64748b' }}>कागजात आईडी:</span> <strong>{showVerifyModal.document_id}</strong>
              </div>
              <div style={{ fontSize: '13px', marginBottom: '8px' }}>
                <span style={{ color: '#64748b' }}>डिजिटल हस्ताक्षर संख्या:</span>{' '}
                <strong>{showVerifyModal.signatures_count} वटा</strong>
              </div>

              {showVerifyModal.signatures &&
                showVerifyModal.signatures.map((sig: any, idx: number) => (
                  <div
                    key={sig.id}
                    style={{
                      borderTop: idx > 0 ? '1px solid #e2e8f0' : 'none',
                      paddingTop: idx > 0 ? '10px' : 0,
                      marginTop: idx > 0 ? '10px' : 0,
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                      सहि गर्ने: {sig.signed_by}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                      प्रमाणपत्र (SHA-256): <code>{sig.cert_thumbprint}</code>
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                      मिति: {sig.signed_at ? new Date(sig.signed_at).toLocaleString('ne-NP') : '—'}
                    </div>
                  </div>
                ))}
            </div>

            <div style={{ textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setShowVerifyModal(null)}
                style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#0f172a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
              >
                बन्द गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {showTippaniModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div style={{ background: '#fff', borderRadius: '16px', maxWidth: '580px', width: '100%', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)' }}>
            <div style={{ padding: '15px 22px', background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)', borderBottom: '3px solid #DC143C', color: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>नयाँ टिप्पणी उठाउनुहोस्</h3>
              <button
                type="button"
                aria-label="बन्द गर्नुहोस्"
                onClick={() => setShowTippaniModal(false)}
                style={{ background: 'rgba(255,255,255,0.18)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', color: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={17} />
              </button>
            </div>
            <form onSubmit={onSubmitTippani} style={{ padding: '20px 24px' }}>
              {files.length > 0 && (
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                    सम्बन्धित डिजिटल फाइल (ऐच्छिक):
                  </label>
                  <select
                    value={tippaniForm.file_id}
                    onChange={(e) => setTippaniForm({ ...tippaniForm, file_id: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}
                  >
                    <option value="">-- सामान्य प्रशासनिक फाइल (स्वचालित) --</option>
                    {files.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.file_no} — {f.subject}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                  टिप्पणीको विषय *
                </label>
                <input
                  type="text"
                  required
                  placeholder="टिप्पणीको संक्षिप्त विषय लेख्नुहोस्"
                  value={tippaniForm.subject}
                  onChange={(e) => setTippaniForm({ ...tippaniForm, subject: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                  उठाउने अधिकृत/कर्मचारी *
                </label>
                <select
                  required
                  value={tippaniForm.initiated_by}
                  onChange={(e) => setTippaniForm({ ...tippaniForm, initiated_by: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}
                >
                  {tippaniForm.initiated_by && !employees.some((e) => e.label === tippaniForm.initiated_by) && (
                    <option value={tippaniForm.initiated_by}>{tippaniForm.initiated_by}</option>
                  )}
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.label}>
                      {emp.isDepartmentHead ? '★ ' : ''}
                      {emp.fullName} ({emp.designation} — {emp.department})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                  टिप्पणीको व्यहोरा *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="निर्णय वा आदेशका लागि पेश गरिएको विस्तृत व्यहोरा..."
                  value={tippaniForm.content_text}
                  onChange={(e) => setTippaniForm({ ...tippaniForm, content_text: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowTippaniModal(false)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#2460B9',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting ? 'पेश हुँदैछ...' : 'टिप्पणी पेश गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {printTippani && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPrintTippani(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1100,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '760px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#ffffff',
              borderRadius: '14px',
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.28)',
              padding: '1.75rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0f4c81', paddingBottom: '1rem', marginBottom: '1.25rem', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#dc2626' }}>स्थानीय सरकार • डिजिटल ई-अफिस प्रणाली</div>
                <h2 style={{ margin: '2px 0', fontSize: '1.25rem', fontWeight: 900, color: '#0f4c81' }}>
                  {palikaName} — टिप्पणी तथा आदेश
                </h2>
                <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                  टिप्पणी नं.: <strong>{printTippani.tippani_no}</strong> • अवस्था:{' '}
                  <strong>{TIPPANI_STATUS_LABELS[printTippani.status]?.label || printTippani.status}</strong>
                </div>
              </div>
              {printQrUrl && (
                <div style={{ textAlign: 'center', flexShrink: 0 }}>
                  <img
                    src={printQrUrl}
                    alt={`QR ${printTippani.tippani_no}`}
                    style={{ width: '96px', height: '96px', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '4px' }}
                  />
                  <div style={{ fontSize: '0.66rem', color: '#475569', fontWeight: 700, marginTop: '2px' }}>QR प्रमाणीकरण</div>
                </div>
              )}
            </div>

            <div style={{ marginBottom: '1rem', padding: '0.75rem 1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 700 }}>विषय:</div>
              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{printTippani.subject}</div>
              <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '6px' }}>
                पेश गर्ने: <strong>{printTippani.initiated_by}</strong>
              </div>
            </div>

            <div
              style={{
                minHeight: '160px',
                padding: '1rem',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: '0.92rem',
                lineHeight: 1.75,
                color: '#1e293b',
                whiteSpace: 'pre-wrap',
                marginBottom: '1.25rem',
              }}
            >
              {stripHtml(printTippani.content_html) || 'व्यहोरा उल्लेख गरिएको छैन।'}
            </div>

            <div style={{ fontSize: '0.74rem', color: '#64748b', background: '#f0f9ff', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1px solid #bae6fd', marginBottom: '1rem' }}>
              यो टिप्पणीको आधिकारिकता अनलाइन जाँच गर्न QR स्क्यान गर्नुहोस् वा{' '}
              <strong>/verify-certificate?code={printTippani.tippani_no}</strong> खोल्नुहोस्।
            </div>

            <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button
                type="button"
                onClick={() => setPrintTippani(null)}
                style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontWeight: 700, cursor: 'pointer' }}
              >
                बन्द गर्नुहोस्
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#0f4c81', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
              >
                <Printer size={15} /> प्रिन्ट / PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

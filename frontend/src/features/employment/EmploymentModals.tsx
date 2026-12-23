import React, { useEffect } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { NepaliDatePicker } from '../../components/common/NepaliDatePicker';
import { Printer, QrCode, Users, X } from 'lucide-react';
import {
  SKILL_CATEGORIES,
  type AllocationFormState,
  type DemandFormState,
  type LogWorkFormState,
  type Project,
  type ProjectFormState,
  type Worker,
  type WorkerFormState,
} from './employmentTypes';

export interface EmploymentModalsProps {
  palikaName: string;
  projects: Project[];
  showAddWorkerModal: boolean;
  setShowAddWorkerModal: React.Dispatch<React.SetStateAction<boolean>>;
  workerForm: WorkerFormState;
  setWorkerForm: React.Dispatch<React.SetStateAction<WorkerFormState>>;
  createWorkerMutation: { mutate: (data: any) => void; isPending: boolean };
  showLogWorkModal: boolean;
  setShowLogWorkModal: React.Dispatch<React.SetStateAction<boolean>>;
  selectedWorkerForLog: Worker | null;
  logWorkForm: LogWorkFormState;
  setLogWorkForm: React.Dispatch<React.SetStateAction<LogWorkFormState>>;
  logWorkMutation: { mutate: (args: { id: string; days: number; work_date_bs: string; remarks: string }) => void; isPending: boolean };
  allocateModalData: Worker | null;
  setAllocateModalData: React.Dispatch<React.SetStateAction<Worker | null>>;
  allocationForm: AllocationFormState;
  setAllocationForm: React.Dispatch<React.SetStateAction<AllocationFormState>>;
  allocateMutation: { mutate: (args: { id: string; data: any }) => void; isPending: boolean };
  showAddProjectModal: boolean;
  setShowAddProjectModal: React.Dispatch<React.SetStateAction<boolean>>;
  projectForm: ProjectFormState;
  setProjectForm: React.Dispatch<React.SetStateAction<ProjectFormState>>;
  createProjectMutation: { mutate: (data: any) => void; isPending: boolean };
  showAddDemandModal: boolean;
  setShowAddDemandModal: React.Dispatch<React.SetStateAction<boolean>>;
  demandForm: DemandFormState;
  setDemandForm: React.Dispatch<React.SetStateAction<DemandFormState>>;
  createDemandMutation: { mutate: (data: any) => void; isPending: boolean };
  cardModalData: Worker | null;
  setCardModalData: React.Dispatch<React.SetStateAction<Worker | null>>;
}

export const EmploymentModals: React.FC<EmploymentModalsProps> = ({
  palikaName,
  projects,
  showAddWorkerModal,
  setShowAddWorkerModal,
  workerForm,
  setWorkerForm,
  createWorkerMutation,
  showLogWorkModal,
  setShowLogWorkModal,
  selectedWorkerForLog,
  logWorkForm,
  setLogWorkForm,
  logWorkMutation,
  allocateModalData,
  setAllocateModalData,
  allocationForm,
  setAllocationForm,
  allocateMutation,
  showAddProjectModal,
  setShowAddProjectModal,
  projectForm,
  setProjectForm,
  createProjectMutation,
  showAddDemandModal,
  setShowAddDemandModal,
  demandForm,
  setDemandForm,
  createDemandMutation,
  cardModalData,
  setCardModalData,
}) => {
  useEffect(() => {
    const anyOpen =
      showAddWorkerModal ||
      showLogWorkModal ||
      Boolean(allocateModalData) ||
      showAddProjectModal ||
      showAddDemandModal ||
      Boolean(cardModalData);
    if (!anyOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (cardModalData) setCardModalData(null);
      else if (allocateModalData) setAllocateModalData(null);
      else if (showLogWorkModal) setShowLogWorkModal(false);
      else if (showAddDemandModal) setShowAddDemandModal(false);
      else if (showAddProjectModal) setShowAddProjectModal(false);
      else if (showAddWorkerModal) setShowAddWorkerModal(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    showAddWorkerModal,
    showLogWorkModal,
    allocateModalData,
    showAddProjectModal,
    showAddDemandModal,
    cardModalData,
    setShowAddWorkerModal,
    setShowLogWorkModal,
    setAllocateModalData,
    setShowAddProjectModal,
    setShowAddDemandModal,
    setCardModalData,
  ]);

  return (
    <>
      {/* ── MODAL 1: ADD WORKER MODAL ────────────────────────────── */}
      {showAddWorkerModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '650px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'linear-gradient(135deg, #065f46 0%, #047857 100%)',
              color: '#fff',
              borderTopLeftRadius: '16px',
              borderTopRightRadius: '16px'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                  नयाँ श्रमिक सूचीकरण फारम (Labour Bank Registration)
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', opacity: 0.9 }}>
                  प्रधानमन्त्री रोजगार कार्यक्रम तथा स्थानीय श्रम बैंकमा नागरिक लगत प्रविष्टि
                </p>
              </div>
              <button
                onClick={() => setShowAddWorkerModal(false)}
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createWorkerMutation.mutate({
                  fullName: workerForm.fullName,
                  citizenshipNo: workerForm.citizenshipNo,
                  gender: workerForm.gender,
                  contactPhone: workerForm.phone,
                  wardNumber: Number(workerForm.wardNumber),
                  toleVillage: workerForm.tole,
                  skillCategory: workerForm.skillCategory,
                  skillLevel: workerForm.skillLevel,
                  dailyWageRate: Number(workerForm.dailyWageRate),
                  guaranteedDaysAllocated: Number(workerForm.guaranteedDaysAllocated),
                  bankName: workerForm.bankName,
                  bankAccountNo: workerForm.bankAccountNo,
                  pmepFiscalYear: workerForm.pmepFiscalYear,
                  notes: workerForm.notes
                });
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    श्रमिकको पूरा नाम *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="उदा: मिङ्मार तामाङ"
                    value={workerForm.fullName}
                    onChange={(e) => setWorkerForm({ ...workerForm, fullName: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    नागरिकता वा राष्ट्रिय परिचयपत्र नं *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="२७-०१-७२-०३४२१"
                    value={workerForm.citizenshipNo}
                    onChange={(e) => setWorkerForm({ ...workerForm, citizenshipNo: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    लिङ्ग
                  </label>
                  <select
                    value={workerForm.gender}
                    onChange={(e) => setWorkerForm({ ...workerForm, gender: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                  >
                    <option value="पुरुष">पुरुष</option>
                    <option value="महिला">महिला</option>
                    <option value="अन्य">अन्य</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    सम्पर्क फोन नम्बर
                  </label>
                  <input
                    type="text"
                    placeholder="९८४१२३४५६७"
                    value={workerForm.phone}
                    onChange={(e) => setWorkerForm({ ...workerForm, phone: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    वडा नम्बर
                  </label>
                  <select
                    value={workerForm.wardNumber}
                    onChange={(e) => setWorkerForm({ ...workerForm, wardNumber: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                  >
                    {getTenantWardNumbers().map((w) => (
                      <option key={w} value={w}>वडा नं. {w}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                  टोल / बस्ती
                </label>
                <input
                  type="text"
                  placeholder="उदा: भोताङ, गाम्चेत"
                  value={workerForm.tole}
                  onChange={(e) => setWorkerForm({ ...workerForm, tole: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    सीप क्षेत्र (Skill Category)
                  </label>
                  <select
                    value={workerForm.skillCategory}
                    onChange={(e) => setWorkerForm({ ...workerForm, skillCategory: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                  >
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    सीप तह (Skill Level)
                  </label>
                  <select
                    value={workerForm.skillLevel}
                    onChange={(e) => setWorkerForm({ ...workerForm, skillLevel: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                  >
                    <option value="दक्ष (Skilled)">दक्ष (Skilled)</option>
                    <option value="अर्धदक्ष (Semi-skilled)">अर्धदक्ष (Semi-skilled)</option>
                    <option value="सामान्य (Unskilled)">सामान्य (Unskilled)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    दैनिक ज्याला दर (रु.)
                  </label>
                  <input
                    type="number"
                    value={workerForm.dailyWageRate}
                    onChange={(e) => setWorkerForm({ ...workerForm, dailyWageRate: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    न्यूनतम रोजगार ग्यारेन्टी (दिन)
                  </label>
                  <input
                    type="number"
                    value={workerForm.guaranteedDaysAllocated}
                    onChange={(e) => setWorkerForm({ ...workerForm, guaranteedDaysAllocated: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    बैंकको नाम
                  </label>
                  <input
                    type="text"
                    value={workerForm.bankName}
                    onChange={(e) => setWorkerForm({ ...workerForm, bankName: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    बैंक खाता नम्बर
                  </label>
                  <input
                    type="text"
                    placeholder="०२३००१०००४५१२३"
                    value={workerForm.bankAccountNo}
                    onChange={(e) => setWorkerForm({ ...workerForm, bankAccountNo: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddWorkerModal(false)}
                  style={{
                    padding: '0.6rem 1.25rem',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={createWorkerMutation.isPending}
                  style={{
                    padding: '0.6rem 1.5rem',
                    background: '#047857',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {createWorkerMutation.isPending ? 'दर्ता हुँदैछ...' : 'श्रमिक सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 2: LOG WORK DAYS MODAL ─────────────────────────── */}
      {showLogWorkModal && selectedWorkerForLog && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '500px',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'linear-gradient(135deg, #b45309 0%, #d97706 100%)',
              color: '#fff',
              borderTopLeftRadius: '16px',
              borderTopRightRadius: '16px'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                  कार्य दिन तथा हाजिरी प्रविष्टि
                </h3>
                <p style={{ margin: '0.15rem 0 0', fontSize: '0.75rem', opacity: 0.9 }}>
                  श्रमिक: {selectedWorkerForLog.fullName || selectedWorkerForLog.full_name} ({selectedWorkerForLog.workerId || selectedWorkerForLog.worker_id})
                </p>
              </div>
              <button
                onClick={() => setShowLogWorkModal(false)}
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                logWorkMutation.mutate({
                  id: selectedWorkerForLog.id,
                  days: Number(logWorkForm.days),
                  work_date_bs: logWorkForm.work_date_bs,
                  remarks: logWorkForm.remarks
                });
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                  काम गरेको दिन संख्या (Days) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max="100"
                  value={logWorkForm.days}
                  onChange={(e) => setLogWorkForm({ ...logWorkForm, days: Number(e.target.value) })}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '1rem', fontWeight: 700 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                  कार्य मिति (वि.सं.)
                </label>
                <input
                  type="text"
                  value={logWorkForm.work_date_bs}
                  onChange={(e) => setLogWorkForm({ ...logWorkForm, work_date_bs: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                  कैफियत (Remarks)
                </label>
                <input
                  type="text"
                  value={logWorkForm.remarks}
                  onChange={(e) => setLogWorkForm({ ...logWorkForm, remarks: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div style={{
                background: '#fef3c7',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                fontSize: '0.82rem',
                color: '#92400e'
              }}>
                थपिने ज्याला: <strong>रु. {((selectedWorkerForLog.dailyWageRate || selectedWorkerForLog.daily_wage_rate || 850) * logWorkForm.days).toLocaleString('ne-NP')}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowLogWorkModal(false)}
                  style={{
                    padding: '0.6rem 1.25rem',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={logWorkMutation.isPending}
                  style={{
                    padding: '0.6rem 1.5rem',
                    background: '#d97706',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {logWorkMutation.isPending ? 'दर्ता हुँदैछ...' : 'हाजिरी सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 3: ALLOCATE PROJECT MODAL ──────────────────────── */}
      {allocateModalData && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '520px',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
              color: '#fff',
              borderTopLeftRadius: '16px',
              borderTopRightRadius: '16px'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                  विकास आयोजनामा परिचालन गर्नुहोस्
                </h3>
                <p style={{ margin: '0.15rem 0 0', fontSize: '0.75rem', opacity: 0.9 }}>
                  श्रमिक: {allocateModalData.fullName || allocateModalData.full_name} ({allocateModalData.workerId || allocateModalData.worker_id})
                </p>
              </div>
              <button
                onClick={() => setAllocateModalData(null)}
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                allocateMutation.mutate({
                  id: allocateModalData.id,
                  data: {
                    projectTitle: allocationForm.projectTitle,
                    days: Number(allocationForm.days),
                    dailyWageRate: Number(allocationForm.dailyWageRate)
                  }
                });
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                  आयोजना चयन गर्नुहोस् *
                </label>
                <select
                  required
                  value={allocationForm.projectTitle}
                  onChange={(e) => setAllocationForm({ ...allocationForm, projectTitle: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                >
                  <option value="">-- विकास आयोजना छान्नुहोस् --</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.title}>
                      [{p.project_code}] वडा नं {p.ward_number} - {p.title}
                    </option>
                  ))}
                  <option value="पाँचपोखरी थाङपाल कृषि सडक स्तरोन्नति">पाँचपोखरी थाङपाल कृषि सडक स्तरोन्नति</option>
                  <option value="मानेखर्क पहिरो रोकथाम बायो-इन्जिनियरिङ">मानेखर्क पहिरो रोकथाम बायो-इन्जिनियरिङ</option>
                  <option value="सिम्पालकाभ्रे गोरेटो बाटो मर्मत">सिम्पालकाभ्रे गोरेटो बाटो मर्मत</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    खटाइने दिन संख्या
                  </label>
                  <input
                    type="number"
                    value={allocationForm.days}
                    onChange={(e) => setAllocationForm({ ...allocationForm, days: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    दैनिक ज्याला दर (रु.)
                  </label>
                  <input
                    type="number"
                    value={allocationForm.dailyWageRate}
                    onChange={(e) => setAllocationForm({ ...allocationForm, dailyWageRate: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setAllocateModalData(null)}
                  style={{
                    padding: '0.6rem 1.25rem',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={allocateMutation.isPending}
                  style={{
                    padding: '0.6rem 1.5rem',
                    background: '#1e40af',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {allocateMutation.isPending ? 'खटाउँदै...' : 'आयोजनामा परिचालन गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 4: ADD PMEP PROJECT MODAL ──────────────────────── */}
      {showAddProjectModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '600px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)',
              color: '#fff',
              borderTopLeftRadius: '16px',
              borderTopRightRadius: '16px'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                  नयाँ PMEP रोजगारी आयोजना प्रविष्टि
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', opacity: 0.9 }}>
                  श्रममूलक पूर्वाधार आयोजना, बजेट तथा मानव-दिन लक्ष्य दर्ता
                </p>
              </div>
              <button
                onClick={() => setShowAddProjectModal(false)}
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createProjectMutation.mutate({
                  title: projectForm.title,
                  ward_number: Number(projectForm.ward_number),
                  tole_village: projectForm.tole_village,
                  allocated_budget: Number(projectForm.allocated_budget),
                  target_person_days: Number(projectForm.target_person_days),
                  daily_wage_rate: Number(projectForm.daily_wage_rate),
                  supervisor_name: projectForm.supervisor_name,
                  supervisor_phone: projectForm.supervisor_phone,
                  status: projectForm.status,
                  fiscal_year: projectForm.fiscal_year,
                  start_date_bs: projectForm.start_date_bs,
                  end_date_bs: projectForm.end_date_bs
                });
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                  आयोजनाको नाम *
                </label>
                <input
                  type="text"
                  required
                  placeholder="उदा: भोताङ-मानेखर्क कृषि सडक तथा ग्याभियन पर्खाल निर्माण"
                  value={projectForm.title}
                  onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    वडा नम्बर
                  </label>
                  <select
                    value={projectForm.ward_number}
                    onChange={(e) => setProjectForm({ ...projectForm, ward_number: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                  >
                    {getTenantWardNumbers().map((w) => (
                      <option key={w} value={w}>वडा नं. {w}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    टोल / बस्ती
                  </label>
                  <input
                    type="text"
                    placeholder="उदा: धाप बजार"
                    value={projectForm.tole_village}
                    onChange={(e) => setProjectForm({ ...projectForm, tole_village: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    विनियोजित बजेट (रु.)
                  </label>
                  <input
                    type="number"
                    value={projectForm.allocated_budget}
                    onChange={(e) => setProjectForm({ ...projectForm, allocated_budget: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    लक्ष्य मानव-दिन (Target Days)
                  </label>
                  <input
                    type="number"
                    value={projectForm.target_person_days}
                    onChange={(e) => setProjectForm({ ...projectForm, target_person_days: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    सुपरभाइजर / प्राविधिक नाम
                  </label>
                  <input
                    type="text"
                    placeholder="उदा: केशव खड्का"
                    value={projectForm.supervisor_name}
                    onChange={(e) => setProjectForm({ ...projectForm, supervisor_name: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    सम्पर्क फोन
                  </label>
                  <input
                    type="text"
                    placeholder="९८४१२३४५६१"
                    value={projectForm.supervisor_phone}
                    onChange={(e) => setProjectForm({ ...projectForm, supervisor_phone: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddProjectModal(false)}
                  style={{
                    padding: '0.6rem 1.25rem',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={createProjectMutation.isPending}
                  style={{
                    padding: '0.6rem 1.5rem',
                    background: '#1e40af',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {createProjectMutation.isPending ? 'दर्ता हुँदैछ...' : 'आयोजना सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 5: ADD LABOUR DEMAND MODAL ─────────────────────── */}
      {showAddDemandModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '520px',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'linear-gradient(135deg, #1c3b6a 0%, #264f8b 100%)',
              color: '#fff',
              borderTopLeftRadius: '16px',
              borderTopRightRadius: '16px'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                  निजी / स्थानीय रोजगार माग दर्ता फारम
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', opacity: 0.9 }}>
                  स्थानीय रोजगारदाताबाट श्रम बैंकमा आएको जनशक्ति माग प्रविष्टि
                </p>
              </div>
              <button
                onClick={() => setShowAddDemandModal(false)}
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createDemandMutation.mutate({
                  employer_name: demandForm.employer_name,
                  contact_person: demandForm.contact_person,
                  contact_phone: demandForm.contact_phone,
                  ward_number: Number(demandForm.ward_number),
                  skill_required: demandForm.skill_required,
                  required_count: Number(demandForm.required_count),
                  daily_wage_offered: Number(demandForm.daily_wage_offered),
                  work_duration_days: Number(demandForm.work_duration_days),
                  status: demandForm.status
                });
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                  रोजगारदाता / फार्म / कम्पनीको नाम *
                </label>
                <input
                  type="text"
                  required
                  placeholder="उदा: पाँचपोखरी स्याउ तथा किवी फार्म"
                  value={demandForm.employer_name}
                  onChange={(e) => setDemandForm({ ...demandForm, employer_name: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    सम्पर्क व्यक्ति
                  </label>
                  <input
                    type="text"
                    placeholder="दावा शेर्पा"
                    value={demandForm.contact_person}
                    onChange={(e) => setDemandForm({ ...demandForm, contact_person: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    सम्पर्क नम्बर
                  </label>
                  <input
                    type="text"
                    placeholder="९८५१२३४५६७"
                    value={demandForm.contact_phone}
                    onChange={(e) => setDemandForm({ ...demandForm, contact_phone: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    आवश्यक सीप
                  </label>
                  <select
                    value={demandForm.skill_required}
                    onChange={(e) => setDemandForm({ ...demandForm, skill_required: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                  >
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    संख्या (जना)
                  </label>
                  <input
                    type="number"
                    value={demandForm.required_count}
                    onChange={(e) => setDemandForm({ ...demandForm, required_count: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    प्रस्तावित दैनिक ज्याला (रु.)
                  </label>
                  <input
                    type="number"
                    value={demandForm.daily_wage_offered}
                    onChange={(e) => setDemandForm({ ...demandForm, daily_wage_offered: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                    कार्य अवधि (दिन)
                  </label>
                  <input
                    type="number"
                    value={demandForm.work_duration_days}
                    onChange={(e) => setDemandForm({ ...demandForm, work_duration_days: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddDemandModal(false)}
                  style={{
                    padding: '0.6rem 1.25rem',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={createDemandMutation.isPending}
                  style={{
                    padding: '0.6rem 1.5rem',
                    background: '#7c3aed',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {createDemandMutation.isPending ? 'दर्ता हुँदैछ...' : 'माग दर्ता गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 6: LABOUR IDENTITY CARD PRINT MODAL ────────────── */}
      {cardModalData && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '480px',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            overflow: 'hidden'
          }}>
            {/* Printable Card Area */}
            <div id="esc-labour-card" style={{
              padding: '1.5rem',
              background: 'linear-gradient(145deg, #f0fdf4 0%, #ecfdf5 100%)',
              border: '2px solid #059669',
              borderRadius: '14px',
              margin: '1.25rem',
              position: 'relative'
            }}>
              {/* Header */}
              <div style={{ textAlign: 'center', borderBottom: '1.5px solid #059669', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#065f46' }}>
                  {palikaName} | रोजगार सेवा केन्द्र (ESC)
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#064e3b', margin: '0.2rem 0' }}>
                  डिजिटल श्रम परिचयपत्र (Labour Identity Card)
                </div>
                <div style={{ fontSize: '0.7rem', color: '#047857' }}>
                  श्रम, रोजगार तथा सामाजिक सुरक्षा मन्त्रालय / PMEP
                </div>
              </div>

              {/* Body */}
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <div style={{
                  width: '90px',
                  height: '105px',
                  background: '#e2e8f0',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'column',
                  color: '#64748b'
                }}>
                  <Users size={36} />
                  <span style={{ fontSize: '0.65rem', marginTop: '0.2rem' }}>फोटो</span>
                </div>

                <div style={{ flex: 1, fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  <div>
                    <span style={{ color: '#64748b' }}>संकेत नं: </span>
                    <strong style={{ color: '#047857', fontSize: '0.9rem' }}>
                      {cardModalData.workerId || cardModalData.worker_id}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>नाम: </span>
                    <strong style={{ color: '#0f172a' }}>
                      {cardModalData.fullName || cardModalData.full_name}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>नागरिकता: </span>
                    <span>{cardModalData.citizenshipNo || cardModalData.citizenship_no}</span>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>ठेगाना: </span>
                    <span>वडा नं. {cardModalData.wardNumber || cardModalData.ward_number}, {cardModalData.tole || cardModalData.toleVillage || palikaName}</span>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>सीप वर्ग: </span>
                    <strong style={{ color: '#065f46' }}>{cardModalData.skillCategory || cardModalData.skill_category}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>दैनिक दर: </span>
                    <strong>रु. {Number(cardModalData.dailyWageRate || cardModalData.daily_wage_rate || 850).toLocaleString('ne-NP')}</strong>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div style={{
                marginTop: '1rem',
                paddingTop: '0.65rem',
                borderTop: '1px dashed #059669',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                fontSize: '0.72rem',
                color: '#64748b'
              }}>
                <div>
                  जारी मिति: {cardModalData.registeredDateBs || '२०८१-०१-१५'}<br />
                  आर्थिक वर्ष: {cardModalData.pmepFiscalYear || '२०८१/०८२'}
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ width: '80px', borderBottom: '1px solid #334155', marginBottom: '2px' }} />
                  प्रमुख प्रशासकीय अधिकृत
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div style={{ padding: '0.75rem 1.25rem 1.25rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                onClick={() => setCardModalData(null)}
                style={{
                  padding: '0.55rem 1rem',
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                बन्द गर्नुहोस्
              </button>
              <button
                onClick={() => window.print()}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.55rem 1.25rem',
                  background: '#047857',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <Printer size={16} /> कार्ड प्रिन्ट गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

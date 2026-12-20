export interface Worker {
  id: string;
  workerId: string;
  worker_id?: string;
  fullName: string;
  full_name?: string;
  citizenshipNo: string;
  citizenship_no?: string;
  gender?: string;
  phone?: string;
  contactPhone?: string;
  contact_phone?: string;
  wardNumber: number;
  ward_number?: number;
  tole?: string;
  toleVillage?: string;
  tole_village?: string;
  skillCategory: string;
  skill_category?: string;
  skillLevel?: string;
  skill_level?: string;
  dailyWageRate: number;
  daily_wage_rate?: number;
  guaranteedDaysAllocated: number;
  guaranteed_days_allocated?: number;
  totalDaysWorked?: number;
  total_days_worked?: number;
  allocatedProject?: string;
  allocated_project?: string;
  totalWagePaid?: number;
  total_wage_paid?: number;
  bankName?: string;
  bank_name?: string;
  bankAccountNo?: string;
  bank_account_no?: string;
  status: string;
  pmepFiscalYear?: string;
  registeredDateBs?: string;
  notes?: string;
}

export interface Project {
  id: string;
  project_code: string;
  title: string;
  ward_number: number;
  tole_village?: string;
  allocated_budget: number;
  target_person_days: number;
  completed_person_days: number;
  daily_wage_rate: number;
  workers_count: number;
  supervisor_name?: string;
  supervisor_phone?: string;
  status: string;
  fiscal_year?: string;
  start_date_bs?: string;
  end_date_bs?: string;
}

export interface WorkLog {
  id: string;
  worker_id: string;
  worker_name: string;
  project_title: string;
  ward_number: number;
  work_date_bs: string;
  days_worked: number;
  daily_wage_rate: number;
  wage_amount: number;
  payout_status: string;
  voucher_no?: string;
  remarks?: string;
  created_at?: string;
}

export interface LabourDemand {
  id: string;
  employer_name: string;
  contact_person?: string;
  contact_phone?: string;
  ward_number: number;
  skill_required: string;
  required_count: number;
  daily_wage_offered: number;
  work_duration_days: number;
  status: string;
  created_at?: string;
}

export interface EmploymentSummary {
  totalRegistered: number;
  totalDeployed: number;
  guaranteed100DaysCompleted: number;
  totalPersonDaysGenerated: number;
  totalWageDisbursedNPR: number;
  totalProjects?: number;
  activeProjects?: number;
  completedProjects?: number;
  totalProjectBudget?: number;
  totalDemands?: number;
  skillBreakdown?: { skill: string; count: string }[];
  wardBreakdown?: { ward: number; count: string }[];
}

export const SKILL_CATEGORIES = [
  'डकर्मी (Mason)',
  'सिकर्मी (Carpenter)',
  'प्लम्बर (Plumber)',
  'विद्युतकर्म (Electrician)',
  'सवारी चालक (Driver)',
  'भारी यन्त्र अपरेटर (Heavy Equipment)',
  'कृषि तथा पशुपालन (Agri-Labor)',
  'सामान्य निर्माण श्रमिक (General Construction)',
  'ग्याभियन तथा सडक मर्मत (Road Maintenance)',
];


export interface WorkerFormState {
  fullName: string;
  citizenshipNo: string;
  gender: string;
  phone: string;
  wardNumber: number;
  tole: string;
  skillCategory: string;
  skillLevel: string;
  dailyWageRate: number;
  guaranteedDaysAllocated: number;
  bankName: string;
  bankAccountNo: string;
  pmepFiscalYear: string;
  notes: string;
}

export interface ProjectFormState {
  title: string;
  ward_number: number;
  tole_village: string;
  allocated_budget: number;
  target_person_days: number;
  daily_wage_rate: number;
  supervisor_name: string;
  supervisor_phone: string;
  status: string;
  fiscal_year: string;
  start_date_bs: string;
  end_date_bs: string;
}

export interface DemandFormState {
  employer_name: string;
  contact_person: string;
  contact_phone: string;
  ward_number: number;
  skill_required: string;
  required_count: number;
  daily_wage_offered: number;
  work_duration_days: number;
  status: string;
}

export interface LogWorkFormState {
  days: number;
  work_date_bs: string;
  remarks: string;
}

export interface AllocationFormState {
  projectTitle: string;
  days: number;
  dailyWageRate: number;
}

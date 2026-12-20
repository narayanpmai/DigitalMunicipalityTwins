export interface Tippani {
  id: string;
  tippani_no: string;
  subject: string;
  initiated_by: string;
  status: string;
  content_html?: string;
  file_id?: string;
  created_at?: string;
}

export interface FileMovement {
  id: string;
  file_id: string;
  file_no: string;
  file_subject: string;
  from_employee_id: string;
  to_employee_id: string;
  from_branch?: string | null;
  to_branch?: string | null;
  current_branch?: string | null;
  action_requested: string;
  remarks: string;
  is_read: boolean;
  action_taken_date?: string;
  dispatched_at: string;
}

export interface EOfficeFileItem {
  id: string;
  file_no: string;
  subject: string;
  classification: string;
  status: string;
  created_by_branch?: string | null;
  current_branch?: string | null;
  current_owner_id?: string | null;
  tippanis_count?: number;
  movements_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface BranchDirItem {
  id: string;
  name: string;
  code?: string | null;
  type?: string;
  wardNumber?: number | null;
  headEmployeeName?: string | null;
  headEmployeeId?: string | null;
  headDesignation?: string | null;
}

export interface EmpDirItem {
  id: string;
  employeeId?: string | null;
  fullName: string;
  designation?: string | null;
  department?: string | null;
  branchCode?: string | null;
  isDepartmentHead: boolean;
  userId?: string | null;
  displayOrder: number;
  label: string;
}

export interface BranchSummaryItem {
  branchId: string;
  branchName: string;
  branchCode?: string | null;
  branchType?: string;
  wardNumber?: number | null;
  headEmployeeName?: string | null;
  headDesignation?: string | null;
  activeFilesCount: number;
  incomingMovementsCount: number;
  unreadCount: number;
  outgoingMovementsCount: number;
}

export interface DigitalSignature {
  id: string;
  document_id: string;
  document_type: string;
  signed_by: string;
  cert_thumbprint: string;
  signature_payload: string;
  signed_at: string;
}

export interface EOfficeStats {
  totalFiles: number;
  openFiles: number;
  totalTippani: number;
  approvedTippani: number;
  pendingTippani: number;
  totalMovements: number;
  totalDigitalSignatures: number;
}

export type SubTabKey = 'movements' | 'branches' | 'tippani' | 'signatures';

export const FILE_STATUS_LABELS: Record<string, { label: string; bg: string; color: string }> = {
  Open: { label: 'खुला (Open)', bg: '#ECFDF5', color: '#047857' },
  'In Progress': { label: 'प्रक्रियामा', bg: '#EFF6FF', color: '#19478C' },
  Closed: { label: 'सम्पन्न', bg: '#F1F5F9', color: '#475569' },
};

export const TIPPANI_STATUS_LABELS: Record<string, { label: string; bg: string; color: string }> = {
  Approved: { label: 'स्वीकृत', bg: '#ECFDF5', color: '#059669' },
  Pending: { label: 'विचाराधीन', bg: '#FFFBEB', color: '#D97706' },
  Draft: { label: 'मस्यौदा', bg: '#F1F5F9', color: '#475569' },
  Rejected: { label: 'अस्वीकृत', bg: '#FEF2F2', color: '#DC2626' },
};

export const stripHtml = (raw?: string): string => {
  if (!raw) return '';
  return raw.replace(/<[^>]*>/g, '').trim();
};

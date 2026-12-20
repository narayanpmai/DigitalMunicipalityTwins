import type React from 'react';
import type { Application, OfficialReceipt, Vacancy } from '../types';

export interface RecruitmentRefundForm {
  applicationNo: string;
  refundAmount: number;
  reason: string;
  bankInfo: string;
}

export interface RecruitmentVacancyForm {
  vacancyNo: string;
  title: string;
  serviceGroup: string;
  level: string;
  openingsCount: number;
  employmentType: string;
  applicationFee: number;
  inclusiveGroupFee: number;
  minQualification: string;
  publishDateBs: string;
  deadlineDateBs: string;
  examDateBs: string;
  examCenter: string;
  status: string;
  description: string;
}

export interface RecruitmentEditVacancyForm extends RecruitmentVacancyForm {
  id: string;
}

export interface RecruitmentVerifyForm {
  status: string;
  rejectionReason: string;
  admitCardRollNo: string;
  examCenter: string;
  examDateTime: string;
  confirmPayment: boolean;
}

export interface RecruitmentOnboardForm {
  employeeId: string;
  department: string;
  designation: string;
  levelGrade: string;
  serviceGroup: string;
  employmentType: string;
  appointmentDateBs: string;
  joinDateBs: string;
  remarks: string;
}

export interface RecruitmentAppDocItem {
  key: string;
  label: string;
  fileTag: string;
  url?: string;
  isImg?: boolean;
}

export interface RecruitmentAdminModalsProps {
  dynamicPalikaName: string;
  dynamicPalikaLogo: string;
  dynamicEmblemUrl: string;
  dynamicProvinceCountry: string;
  dynamicOfficeTitle: string;
  dynamicAddress: string;

  showReceiptModal: boolean;
  setShowReceiptModal: React.Dispatch<React.SetStateAction<boolean>>;
  activeReceipt: OfficialReceipt | null;
  receiptQrDataUrl: string;

  showRefundModal: boolean;
  setShowRefundModal: React.Dispatch<React.SetStateAction<boolean>>;
  refundForm: RecruitmentRefundForm;
  setRefundForm: React.Dispatch<React.SetStateAction<RecruitmentRefundForm>>;
  refundMutation: { mutate: (payload: any) => void; isPending: boolean };

  showAddVacancyModal: boolean;
  setShowAddVacancyModal: React.Dispatch<React.SetStateAction<boolean>>;
  vacancyForm: RecruitmentVacancyForm;
  setVacancyForm: React.Dispatch<React.SetStateAction<RecruitmentVacancyForm>>;
  createVacancyMutation: { mutate: (data: any) => void; isPending: boolean };

  showEditVacancyModal: boolean;
  setShowEditVacancyModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingVacancy: Vacancy | null;
  setEditingVacancy: React.Dispatch<React.SetStateAction<Vacancy | null>>;
  editVacancyForm: RecruitmentEditVacancyForm;
  setEditVacancyForm: React.Dispatch<React.SetStateAction<RecruitmentEditVacancyForm>>;
  updateVacancyMutation: { mutate: (args: { id: string; data: any }) => void; isPending: boolean };

  showVerifyModal: boolean;
  setShowVerifyModal: React.Dispatch<React.SetStateAction<boolean>>;
  showDetailModal: boolean;
  setShowDetailModal: React.Dispatch<React.SetStateAction<boolean>>;
  selectedApp: Application | null;
  setSelectedApp: React.Dispatch<React.SetStateAction<Application | null>>;
  verifyForm: RecruitmentVerifyForm;
  setVerifyForm: React.Dispatch<React.SetStateAction<RecruitmentVerifyForm>>;
  verifyMutation: { mutate: (args: { appId: string; payload: any }) => void; isPending: boolean };
  getAppDocuments: (app: Application | null) => RecruitmentAppDocItem[];
  isZipping: boolean;
  downloadingDocKey: string | null;
  handleDownloadAllDocsAsZip: (app: Application) => Promise<void> | void;
  handleDownloadSingleDoc: (url: string, fileTag: string, app: Application) => Promise<void> | void;
  setPreviewDoc: React.Dispatch<React.SetStateAction<{ url: string; label: string; isImg?: boolean } | null>>;
  openOnboardModal: (app: Application) => void;

  showOnboardModal: boolean;
  setShowOnboardModal: React.Dispatch<React.SetStateAction<boolean>>;
  onboardingApp: Application | null;
  setOnboardingApp: React.Dispatch<React.SetStateAction<Application | null>>;
  onboardSuccessData: any;
  setOnboardSuccessData: React.Dispatch<React.SetStateAction<any>>;
  onboardForm: RecruitmentOnboardForm;
  setOnboardForm: React.Dispatch<React.SetStateAction<RecruitmentOnboardForm>>;
  isOnboardingLoading: boolean;
  handleConfirmOnboard: () => Promise<void> | void;
  withCurrentOption: (current?: string | null) => string[];
  navigate: (to: string) => void;
}

import React from 'react';
import { RecruitmentVacancyModals } from './RecruitmentVacancyModals';
import { RecruitmentApplicantModals } from './RecruitmentApplicantModals';
import type { RecruitmentAdminModalsProps } from './recruitmentAdminModalTypes';

export type {
  RecruitmentRefundForm,
  RecruitmentVacancyForm,
  RecruitmentEditVacancyForm,
  RecruitmentVerifyForm,
  RecruitmentOnboardForm,
  RecruitmentAppDocItem,
  RecruitmentAdminModalsProps,
} from './recruitmentAdminModalTypes';

/**
 * Lazy-loaded administrative, scrutiny, vacancy, receipt, refund, and HRMS onboarding modals.
 */
export const RecruitmentAdminModals: React.FC<RecruitmentAdminModalsProps> = (props) => {
  return (
    <>
      <RecruitmentVacancyModals {...props} />
      <RecruitmentApplicantModals {...props} />
    </>
  );
};

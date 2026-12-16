import React from 'react';
import {
  Award,
  CheckCircle,
  CreditCard,
  DollarSign,
  Download,
  Eye,
  FileCheck,
  FileSignature,
  History,
  Landmark,
  Loader2,
  Lock,
  Phone,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { Pagination } from '../../../components/common/Pagination';
import type { Application, Vacancy, VerifyFormState } from '../types';

export interface PaginationState {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  startIndex: number;
  endIndex: number;
  paginatedItems: Application[];
  setCurrentPage: (page: number) => void;
  setPageSize: (size: number) => void;
}

export interface ApplicationsReviewTabProps {
  searchTerm: string;
  setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
  statusFilter: string;
  setStatusFilter: React.Dispatch<React.SetStateAction<string>>;
  paymentFilter: string;
  setPaymentFilter: React.Dispatch<React.SetStateAction<string>>;
  refetchApps: () => void;
  refetchSummary: () => void;
  handleExportExcel: () => void;
  isExportingExcel: boolean;
  filteredApplications: Application[];
  isAppsLoading: boolean;
  appPagination: PaginationState;
  vacancies: Vacancy[];
  handleConfirmPayment: (appNo: string) => void;
  handleFetchReceipt: (appNo: string) => void;
  setSelectedApp: React.Dispatch<React.SetStateAction<Application | null>>;
  setShowDetailModal: React.Dispatch<React.SetStateAction<boolean>>;
  setVerifyForm: React.Dispatch<React.SetStateAction<VerifyFormState>>;
  setShowVerifyModal: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedApprovalApp: React.Dispatch<React.SetStateAction<any>>;
  setShowApprovalLetterModal: React.Dispatch<React.SetStateAction<boolean>>;
  setRemoveHrmsApp: React.Dispatch<React.SetStateAction<any>>;
  setServiceContractApp: React.Dispatch<React.SetStateAction<any>>;
  setSelectedAppointmentApp: React.Dispatch<React.SetStateAction<any>>;
  setShowAppointmentModal: React.Dispatch<React.SetStateAction<boolean>>;
  openOnboardModal: (app: Application) => void;
}

export const ApplicationsReviewTab: React.FC<ApplicationsReviewTabProps> = ({
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  paymentFilter,
  setPaymentFilter,
  refetchApps,
  refetchSummary,
  handleExportExcel,
  isExportingExcel,
  filteredApplications,
  isAppsLoading,
  appPagination,
  vacancies,
  handleConfirmPayment,
  handleFetchReceipt,
  setSelectedApp,
  setShowDetailModal,
  setVerifyForm,
  setShowVerifyModal,
  setSelectedApprovalApp,
  setShowApprovalLetterModal,
  setRemoveHrmsApp,
  setServiceContractApp,
  setSelectedAppointmentApp,
  setShowAppointmentModal,
  openOnboardModal,
}) => (
  <div>
    <div className="rec-toolbar">
      <div className="rec-toolbar-group" style={{ flex: 1 }}>
        <div className="rec-input-search-wrapper">
          <Search size={16} className="rec-search-icon" />
          <input
            type="text"
            placeholder="उम्मेदवारको नाम, दरखास्त नं, रसिद नं वा फोन..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="rec-input"
          />
        </div>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rec-select">
          <option value="all">सबै निर्णय अवस्था</option>
          <option value="pending">विचाराधीन (Pending)</option>
          <option value="approved">स्वीकृत (Approved)</option>
          <option value="rejected">अस्वीकृत (Rejected)</option>
        </select>

        <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} className="rec-select">
          <option value="all">सबै भुक्तानी अवस्था</option>
          <option value="paid">✅ भुक्तानी सम्पन्न (PAID)</option>
          <option value="unpaid">⏳ भुक्तानी बाँकी (UNPAID)</option>
        </select>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <button
          onClick={() => {
            refetchApps();
            refetchSummary();
          }}
          className="rec-btn rec-btn-outline"
          style={{ color: '#334155', background: '#f1f5f9', padding: '0.55rem' }}
          title="रिफ्रेस गर्नुहोस्"
        >
          <RefreshCw size={16} />
        </button>
        <button
          type="button"
          onClick={handleExportExcel}
          disabled={isExportingExcel}
          className="rec-btn rec-btn-success"
          style={{ fontSize: '0.8rem', padding: '0.55rem 0.95rem' }}
          title="दरखास्त सूची Excel फाइलमा डाउनलोड गर्नुहोस्"
        >
          {isExportingExcel ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
          <span>{isExportingExcel ? 'डाउनलोड हुँदैछ...' : 'Excel डाउनलोड'}</span>
        </button>
      </div>
    </div>

    <div className="rec-table-card">
      <div className="rec-table-responsive">
        <table className="rec-table">
          <thead>
            <tr>
              <th style={{ textAlign: 'center', width: '50px' }}>क्र.सं.</th>
              <th>दरखास्त नं</th>
              <th>उम्मेदवारको नाम</th>
              <th>पद तथा विज्ञापन</th>
              <th>सम्पर्क / नागरिकता</th>
              <th>दस्तुर भुक्तानी</th>
              <th>रसिद नं</th>
              <th style={{ textAlign: 'center' }}>निर्णय अवस्था</th>
              <th>रोल नं / केन्द्र</th>
              <th style={{ textAlign: 'center' }}>कार्यहरू</th>
            </tr>
          </thead>
          <tbody>
            {filteredApplications.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', padding: '3rem 1rem', color: '#94a3b8' }}>
                  {isAppsLoading ? 'विवरण लोड हुँदैछ...' : 'कुनै दरखास्त फेला परेन।'}
                </td>
              </tr>
            ) : (
              appPagination.paginatedItems.map((app, idx) => {
                const isApproved = app.status.includes('स्वीकृत');
                const isRejected = app.status.includes('अस्वीकृत');
                const isDocIncomplete = app.status.includes('कागजात अपूरो');
                const isResubmitted = app.status.includes('पुनः पेश');
                const hasDeposited =
                  app.paymentStatus === 'PAID' || app.payment_status === 'PAID' || (app.paidAmount || app.paid_amount || 0) > 0;
                const isPendingVerification =
                  app.paymentStatus === 'PENDING_VERIFICATION' || app.payment_status === 'PENDING_VERIFICATION';
                const isPaid = isApproved && hasDeposited;

                return (
                  <tr key={app.id}>
                    <td style={{ textAlign: 'center', fontWeight: 600, color: '#64748b' }}>
                      {appPagination.startIndex + idx + 1}
                    </td>
                    <td>
                      <span className="rec-app-no-badge">{app.applicationNo || app.application_no}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{app.fullNameNp || app.full_name_np}</div>
                      {app.fullNameEn && <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{app.fullNameEn}</div>}
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                        समूह: {app.inclusiveCategories || app.inclusive_categories || 'खुला'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#1e293b' }}>{app.postTitle || app.post_title}</div>
                      <div style={{ fontSize: '0.72rem', color: '#0284c7', fontWeight: 700 }}>
                        {app.vacancyNo || app.vacancy_no}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, color: '#334155' }}>
                        <Phone size={13} color="#64748b" />
                        {app.contactPhone || app.contact_phone}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        ना.नं: {app.citizenshipNo || app.citizenship_no}
                      </div>
                    </td>
                    <td>
                      {isApproved && hasDeposited ? (
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.2rem 0.55rem',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            background: '#dcfce7',
                            color: '#15803d',
                            border: '1px solid #86efac',
                          }}
                        >
                          ✅ PAID (रु. {app.paidAmount || app.paid_amount || 0})
                        </span>
                      ) : isDocIncomplete && hasDeposited ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', alignItems: 'flex-start' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '0.2rem 0.55rem',
                              borderRadius: '4px',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              background: '#fef3c7',
                              color: '#92400e',
                              border: '1px solid #fcd34d',
                            }}
                            title="रकम दाखिला भए पनि कागजात अपूरो रहेकाले रोक्का अवस्थामा छ"
                          >
                            ⚠️ दाखिला भएको (रोक्का)
                          </span>
                          <span style={{ fontSize: '0.65rem', color: '#b45309', fontWeight: 600 }}>
                            कागजात रुजु भएपछि सदर हुने
                          </span>
                        </div>
                      ) : isResubmitted && hasDeposited ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', alignItems: 'flex-start' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '0.2rem 0.55rem',
                              borderRadius: '4px',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              background: '#e0f2fe',
                              color: '#0369a1',
                              border: '1px solid #bae6fd',
                            }}
                            title="पुनः कागजात पेश भएको - छानबिन प्रक्रियामा"
                          >
                            ⏳ दाखिला भएको (पुनः रुजु)
                          </span>
                          <span style={{ fontSize: '0.65rem', color: '#0284c7', fontWeight: 600 }}>
                            छानबिन प्रक्रियामा
                          </span>
                        </div>
                      ) : hasDeposited && !isRejected ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '0.2rem 0.5rem',
                              borderRadius: '4px',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              background: '#fef9c3',
                              color: '#854d0e',
                              border: '1px solid #fef08a',
                            }}
                            title="उम्मेदवारद्वारा भुक्तानी गरिएको - कार्यालय बैंक रुजु बाँकी"
                          >
                            ⏳ रुजु बाँकी (रु. {app.paidAmount || app.paid_amount || 0})
                          </span>
                          {isPendingVerification && (
                            <button
                              type="button"
                              onClick={() => handleConfirmPayment(app.applicationNo || app.application_no || '')}
                              style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                padding: '0.15rem 0.45rem',
                                borderRadius: '4px',
                                background: '#16a34a',
                                color: '#ffffff',
                                border: 'none',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.2rem',
                              }}
                              title="बैंक स्टेटमेन्ट/भौचर रुजु गरी भुक्तानी स्वीकृत गर्नुहोस्"
                            >
                              ✓ भुक्तानी रुजु
                            </button>
                          )}
                        </div>
                      ) : isRejected && hasDeposited ? (
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.2rem 0.55rem',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            background: '#fee2e2',
                            color: '#991b1b',
                            border: '1px solid #fecaca',
                          }}
                          title="दरखास्त अस्वीकृत भएकोले रकम फिर्ता योग्य"
                        >
                          ❌ फिर्ता योग्य (रु. {app.paidAmount || app.paid_amount || 0})
                        </span>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '0.2rem 0.55rem',
                              borderRadius: '4px',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              background: '#fee2e2',
                              color: '#b91c1c',
                              border: '1px solid #fca5a5',
                            }}
                          >
                            UNPAID
                          </span>
                          <button
                            type="button"
                            onClick={() => handleConfirmPayment(app.applicationNo || app.application_no || '')}
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 600,
                              padding: '0.12rem 0.4rem',
                              borderRadius: '4px',
                              background: '#f8fafc',
                              color: '#475569',
                              border: '1px solid #cbd5e1',
                              cursor: 'pointer',
                            }}
                            title="नगदी वा बैंक भौचर प्राप्त भएको भए सिधै भुक्तानी प्रमाणित गर्नुहोस्"
                          >
                            + भुक्तानी प्रमाणित
                          </button>
                        </div>
                      )}
                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '0.2rem' }}>
                        {app.paymentMethod || app.payment_method}
                      </div>
                    </td>
                    <td>
                      {isApproved && (app.receiptNo || app.receipt_no) ? (
                        <button
                          onClick={() => handleFetchReceipt(app.applicationNo || app.application_no || '')}
                          style={{
                            background: '#eff6ff',
                            border: '1px solid #bfdbfe',
                            color: '#1e40af',
                            padding: '0.2rem 0.45rem',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontFamily: 'monospace',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                          }}
                          title="सदर राजस्व रसिद हेर्नुहोस्"
                        >
                          <Receipt size={12} />
                          {app.receiptNo || app.receipt_no}
                        </button>
                      ) : hasDeposited ? (
                        <span
                          style={{
                            color: '#92400e',
                            background: '#fef3c7',
                            border: '1px solid #fcd34d',
                            padding: '0.15rem 0.45rem',
                            borderRadius: '4px',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.2rem',
                          }}
                          title="दरखास्त स्वीकृत भएपछि मात्र आधिकारिक रसिद जारी हुनेछ"
                        >
                          <Lock size={11} /> रोक्का (सदर बाँकी)
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: '0.72rem' }}>रसिद छैन</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={isApproved ? 'rec-status-approved' : isRejected ? 'rec-status-rejected' : 'rec-status-pending'}>
                        <span className="rec-pulse-dot" />
                        {app.status}
                      </span>
                      {(app.onboardedEmployeeId || app.onboarded_employee_id) && (
                        <div style={{ marginTop: '0.3rem' }}>
                          <a
                            href="/app/employees"
                            className="rec-onboard-success-badge"
                            title="कर्मचारी व्यवस्थापन (HRMS) मा विवरण हेर्नुहोस्"
                          >
                            <CheckCircle size={11} /> {app.onboardedEmployeeId || app.onboarded_employee_id}
                          </a>
                        </div>
                      )}
                    </td>
                    <td>
                      {app.admitCardRollNo || app.admit_card_roll_no ? (
                        <div>
                          <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#1e3a8a', background: '#eff6ff', padding: '0.15rem 0.45rem', borderRadius: '4px', border: '1px solid #bfdbfe', fontSize: '0.72rem' }}>
                            {app.admitCardRollNo || app.admit_card_roll_no}
                          </span>
                          <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '0.2rem', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {app.examCenter || app.exam_center}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '0.72rem' }}>रोल नं तोकिएको छैन</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}>
                        <button
                          onClick={() => {
                            setSelectedApp(app);
                            setShowDetailModal(true);
                          }}
                          className="rec-icon-btn rec-icon-btn-view"
                          title="पूर्ण विवरण तथा कागजात हेर्नुहोस्"
                        >
                          <Eye size={15} />
                        </button>

                        <button
                          onClick={() => {
                            const matchedVac = vacancies.find(
                              (v: any) => v.id === app.vacancyId || v.vacancyNo === app.vacancyNo || v.vacancy_no === app.vacancy_no,
                            );
                            setSelectedApp(app);
                            setVerifyForm({
                              status: app.status.includes('स्वीकृत') ? app.status : 'स्वीकृत (Approved)',
                              rejectionReason: app.rejectionReason || app.rejection_reason || '',
                              admitCardRollNo:
                                app.admitCardRollNo || app.admit_card_roll_no || `2083-ROLL-${String(Math.floor(Math.random() * 899) + 100)}`,
                              examCenter: app.examCenter || app.exam_center || matchedVac?.examCenter || matchedVac?.exam_center || '',
                              examDateTime: app.examDateTime || app.exam_date_time || matchedVac?.examDateBs || matchedVac?.exam_date_bs || '',
                              confirmPayment: !(app.paymentStatus === 'PAID' || app.payment_status === 'PAID'),
                            });
                            setShowVerifyModal(true);
                          }}
                          className="rec-icon-btn rec-icon-btn-verify"
                          title="रुजु तथा निर्णय गर्नुहोस्"
                        >
                          <ShieldCheck size={15} />
                        </button>

                        {app.status.includes('स्वीकृत') && (
                          <button
                            onClick={() => {
                              setSelectedApprovalApp(app);
                              setShowApprovalLetterModal(true);
                            }}
                            className="rec-icon-btn"
                            style={{ background: '#eff6ff', color: '#1d4ed8', borderColor: '#bfdbfe' }}
                            title="आधिकारिक आवेदन स्वीकृति पत्र (Approval Letter) हेर्नुहोस् र प्रिन्ट गर्नुहोस्"
                          >
                            <FileCheck size={15} />
                          </button>
                        )}

                        {app.onboardedEmployeeId || app.onboarded_employee_id ? (
                          <>
                            <a
                              href="/app/employees"
                              className="rec-icon-btn rec-icon-btn-onboarded"
                              title={`HRMS मा दर्ता सम्पन्न (संकेत नं: ${app.onboardedEmployeeId || app.onboarded_employee_id}) - HRMS प्रोफाइल हेर्नुहोस्`}
                            >
                              <UserCheck size={15} />
                            </a>
                            <button
                              onClick={() => setRemoveHrmsApp(app)}
                              className="rec-icon-btn"
                              style={{ background: '#fef2f2', color: '#dc2626', borderColor: '#fecaca' }}
                              title="HRMS पदस्थापन हटाउनुहोस् (Undo Add)"
                            >
                              <UserMinus size={15} />
                            </button>
                            <button
                              onClick={() => setServiceContractApp(app)}
                              className="rec-icon-btn"
                              style={{ background: '#eff6ff', color: '#1d4ed8', borderColor: '#bfdbfe' }}
                              title="सेवा करार सम्झौता पत्र तयार / प्रिन्ट गर्नुहोस्"
                            >
                              <FileSignature size={15} />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedAppointmentApp(app);
                                setShowAppointmentModal(true);
                              }}
                              className="rec-icon-btn"
                              style={{ background: '#fef3c7', color: '#b45309', borderColor: '#fde68a' }}
                              title="करार नियुक्ति तथा पदस्थापन पत्र (Appointment Letter) हेर्नुहोस् र प्रिन्ट गर्नुहोस्"
                            >
                              <Award size={15} />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => openOnboardModal(app)}
                              className="rec-icon-btn rec-icon-btn-onboard"
                              title="कर्मचारी अभिलेख तथा व्यक्तिगत विवरण (HRMS) मा OnBoarding दर्ता गर्नुहोस्"
                            >
                              <UserPlus size={15} />
                            </button>
                            <button
                              onClick={() => setServiceContractApp(app)}
                              className="rec-icon-btn"
                              style={{ background: '#eff6ff', color: '#1d4ed8', borderColor: '#bfdbfe' }}
                              title="सेवा करार सम्झौता पत्र तयार / प्रिन्ट गर्नुहोस्"
                            >
                              <FileSignature size={15} />
                            </button>
                          </>
                        )}

                        {isPaid && (
                          <button
                            onClick={() => handleFetchReceipt(app.applicationNo || app.application_no || '')}
                            className="rec-icon-btn rec-icon-btn-print"
                            title="विद्युतीय राजस्व रसिद हेर्नुहोस्"
                            style={{ background: '#ecfdf5', color: '#059669', borderColor: '#a7f3d0' }}
                          >
                            <Receipt size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        currentPage={appPagination.currentPage}
        totalPages={appPagination.totalPages}
        totalItems={appPagination.totalItems}
        pageSize={appPagination.pageSize}
        startIndex={appPagination.startIndex}
        endIndex={appPagination.endIndex}
        onPageChange={appPagination.setCurrentPage}
        onPageSizeChange={appPagination.setPageSize}
      />
    </div>
  </div>
);

export interface FinanceReconciliationTabProps {
  reconciliation: any;
  adminPayments: any[];
  refetchPayments: () => void;
  refetchRecon: () => void;
  handleConfirmPayment: (appNo: string) => void;
  setRefundForm: React.Dispatch<
    React.SetStateAction<{ applicationNo: string; refundAmount: number; reason: string; bankInfo: string }>
  >;
  setShowRefundModal: React.Dispatch<React.SetStateAction<boolean>>;
  appPagination: PaginationState;
}

export const FinanceReconciliationTab: React.FC<FinanceReconciliationTabProps> = ({
  reconciliation,
  adminPayments,
  refetchPayments,
  refetchRecon,
  handleConfirmPayment,
  setRefundForm,
  setShowRefundModal,
  appPagination,
}) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
    <div className="rec-stats-grid">
      <div className="rec-stat-card">
        <div className="rec-stat-label">
          <span>कुल संकलित राजस्व</span>
          <DollarSign size={16} color="#34d399" />
        </div>
        <div className="rec-stat-value rec-stat-emerald">
          रु. {Number(reconciliation?.total_collected || 0).toLocaleString('ne-NP')}
        </div>
        <div className="rec-stat-sub rec-stat-emerald">सफल कारोबार</div>
      </div>

      <div className="rec-stat-card">
        <div className="rec-stat-label">
          <span>कुल फिर्ता रकम (Refunded)</span>
          <History size={16} color="#f87171" />
        </div>
        <div className="rec-stat-value" style={{ color: '#dc2626' }}>
          रु. {Number(reconciliation?.total_refunded || 0).toLocaleString('ne-NP')}
        </div>
        <div className="rec-stat-sub" style={{ color: '#ef4444' }}>रद्द/फिर्ता कारोबार</div>
      </div>

      <div className="rec-stat-card">
        <div className="rec-stat-label">
          <span>खुद जम्मा रकम (Net Revenue)</span>
          <Landmark size={16} color="#38bdf8" />
        </div>
        <div className="rec-stat-value rec-stat-sky">
          रु. {Number(reconciliation?.net_revenue || 0).toLocaleString('ne-NP')}
        </div>
        <div className="rec-stat-sub" style={{ color: '#38bdf8' }}>पालिका सञ्चित कोष दाखिला</div>
      </div>
    </div>

    <div className="rec-table-card" style={{ padding: '1.25rem' }}>
      <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <CreditCard size={18} color="#0284c7" />
        भुक्तानी गेटवे अनुसार राजस्व संकलन विवरण (Gateway Breakdown)
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        {(reconciliation?.by_gateway || []).map((gw: any, idx: number) => (
          <div key={idx} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>{gw.gateway}</span>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f172a', marginTop: '0.2rem' }}>
              रु. {Number(gw.total || 0).toLocaleString('ne-NP')}
            </div>
            <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600 }}>{gw.count} कारोबार</span>
          </div>
        ))}
      </div>
    </div>

    <div className="rec-table-card">
      <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
          हालसालैका सम्पूर्ण डिजिटल कारोबार अभिलेख (All Transactions)
        </h3>
        <button
          onClick={() => {
            refetchPayments();
            refetchRecon();
          }}
          className="rec-btn rec-btn-outline"
          style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}
        >
          <RefreshCw size={13} /> रिफ्रेस
        </button>
      </div>
      <div className="rec-table-responsive">
        <table className="rec-table">
          <thead>
            <tr>
              <th>कारोबार संकेत (Txn UUID)</th>
              <th>दरखास्त नं</th>
              <th>गेटवे</th>
              <th>रकम (रु.)</th>
              <th>स्थिति (Status)</th>
              <th>मिति तथा समय</th>
              <th>कार्य</th>
            </tr>
          </thead>
          <tbody>
            {adminPayments.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                  कुनै कारोबार फेला परेन।
                </td>
              </tr>
            ) : (
              adminPayments.map((p: any) => (
                <tr key={p.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 800, color: '#1e3a8a' }}>{p.transaction_uuid}</td>
                  <td>
                    <span className="rec-app-no-badge">{p.application_no}</span>
                  </td>
                  <td>
                    <span style={{ fontWeight: 700 }}>{p.gateway}</span>
                  </td>
                  <td style={{ fontWeight: 800, color: '#059669' }}>रु. {Number(p.amount).toLocaleString('ne-NP')}</td>
                  <td>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        background: p.status === 'SUCCESS' ? '#dcfce7' : p.status === 'REFUNDED' ? '#fee2e2' : '#fef3c7',
                        color: p.status === 'SUCCESS' ? '#15803d' : p.status === 'REFUNDED' ? '#b91c1c' : '#d97706',
                      }}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.75rem', color: '#64748b' }}>{new Date(p.created_at).toLocaleString('ne-NP')}</td>
                  <td>
                    {p.status !== 'SUCCESS' && p.status !== 'REFUNDED' && (
                      <button
                        onClick={() => handleConfirmPayment(p.application_no)}
                        className="rec-btn-sm"
                        style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '0.2rem 0.55rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', marginRight: '0.35rem' }}
                        title="कारोबार रुजु गरी भुक्तानी स्वीकृत गर्नुहोस्"
                      >
                        ✓ रुजु (Confirm)
                      </button>
                    )}
                    {p.status === 'SUCCESS' && (
                      <button
                        onClick={() => {
                          setRefundForm({
                            applicationNo: p.application_no,
                            refundAmount: Number(p.amount),
                            reason: 'विज्ञापन रद्द वा दोहोरो भुक्तानी फिर्ता',
                            bankInfo: '',
                          });
                          setShowRefundModal(true);
                        }}
                        className="rec-btn-sm rec-btn-sm-delete"
                        title="रकम फिर्ता प्रक्रिया सुरु गर्नुहोस्"
                      >
                        फिर्ता (Refund)
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        currentPage={appPagination.currentPage}
        totalPages={appPagination.totalPages}
        totalItems={appPagination.totalItems}
        pageSize={appPagination.pageSize}
        startIndex={appPagination.startIndex}
        endIndex={appPagination.endIndex}
        onPageChange={appPagination.setCurrentPage}
        onPageSizeChange={appPagination.setPageSize}
      />
    </div>
  </div>
);

export interface AuditTrailTabProps {
  auditLogs: any[];
  refetchAuditLogs: () => void;
}

export const AuditTrailTab: React.FC<AuditTrailTabProps> = ({ auditLogs, refetchAuditLogs }) => (
  <div className="rec-table-card">
    <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
          अपरिवर्तनीय सुरक्षा तथा वित्तीय अडिट लग (Security Audit Trail)
        </h3>
        <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.2rem 0 0 0' }}>
          उम्मेदवार दरखास्त दर्ता, भुक्तानी प्रमाणीकरण र प्रशासनिक निर्णयहरूको पूर्ण समय-तालिका
        </p>
      </div>
      <button
        onClick={() => refetchAuditLogs()}
        className="rec-btn rec-btn-outline"
        style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}
      >
        <RefreshCw size={13} /> रिफ्रेस
      </button>
    </div>
    <div className="rec-table-responsive">
      <table className="rec-table">
        <thead>
          <tr>
            <th>मिति तथा समय</th>
            <th>इकाइ (Entity)</th>
            <th>कार्य (Action)</th>
            <th>सञ्चालक (Actor)</th>
            <th>IP ठेगाना</th>
            <th>विस्तृत विवरण</th>
          </tr>
        </thead>
        <tbody>
          {auditLogs.length === 0 ? (
            <tr>
              <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                कुनै अडिट लग फेला परेन।
              </td>
            </tr>
          ) : (
            auditLogs.map((log: any) => (
              <tr key={log.id}>
                <td style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                  {new Date(log.created_at || log.createdAt).toLocaleString('ne-NP')}
                </td>
                <td>
                  <span style={{ fontWeight: 800, color: '#1e3a8a', fontSize: '0.75rem' }}>
                    {log.entity_type || log.entityType}
                  </span>
                </td>
                <td>
                  <span style={{ background: '#f1f5f9', padding: '0.2rem 0.45rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700 }}>
                    {log.action}
                  </span>
                </td>
                <td style={{ fontSize: '0.78rem', fontWeight: 700 }}>{log.performed_by || log.performedBy}</td>
                <td style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: '#64748b' }}>
                  {log.ip_address || log.ipAddress || '-'}
                </td>
                <td style={{ fontSize: '0.78rem', color: '#334155' }}>{log.details}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);

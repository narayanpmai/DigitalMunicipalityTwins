import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { X, Printer, Filter, RefreshCw, Paperclip } from 'lucide-react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { citizenServicesApi } from '../../../api/citizenServices';
import { Pagination } from '../../../components/common/Pagination';
import { usePagination } from '../../../hooks/usePagination';
import { type SifarishTemplate } from '../sifarishTemplates';

interface ApplicationsManagementTabProps {
  applications: any[];
  isLoadingApplications: boolean;
  fetchApplications: () => Promise<void>;
  searchTerm: string;
  isWardScopedUser: boolean;
  assignedWard?: number | string | null;
  getTemplateForService: (templateId?: string, serviceType?: string) => SifarishTemplate;
  onPreview: (preview: { template: SifarishTemplate; applicantData?: any; isOfficialIssued?: boolean }) => void;
}

export const ApplicationsManagementTab: React.FC<ApplicationsManagementTabProps> = ({
  applications,
  isLoadingApplications,
  fetchApplications,
  searchTerm,
  isWardScopedUser,
  assignedWard,
  getTemplateForService,
  onPreview,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [wardFilter, setWardFilter] = useState<string>(
    isWardScopedUser && assignedWard ? String(assignedWard) : 'all',
  );
  const [selectedAppForDetail, setSelectedAppForDetail] = useState<any | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  useEffect(() => {
    if (isWardScopedUser && assignedWard) {
      setWardFilter(String(assignedWard));
    }
  }, [isWardScopedUser, assignedWard]);

  const setSelectedTemplateForPreview = onPreview;

  // Status update by ward officer
  const handleUpdateStatus = async (appId: string, newStatus: string, remarks?: string) => {
    setIsUpdatingStatus(true);
    try {
      const updated = await citizenServicesApi.update(appId, {
        status: newStatus as any,
        processedBy: 'रामकृष्ण श्रेष्ठ (वडा सचिव / अधिकृत)',
        remarks: remarks || `अवस्था परिवर्तन: ${newStatus.toUpperCase()}`,
      });

      await fetchApplications();
      if (selectedAppForDetail && selectedAppForDetail.id === appId) {
        setSelectedAppForDetail(updated);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'स्थिति अद्यावधिक गर्न सकिएन।');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Filter applications queue
  const filteredApplications = applications.filter((app) => {
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
    const matchesWard = wardFilter === 'all' || String(app.wardNumber) === wardFilter;
    const matchesSearch =
      !searchTerm ||
      app.applicantName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.applicationNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.applicantPhone?.includes(searchTerm);
    return matchesStatus && matchesWard && matchesSearch;
  });

  const appsPagination = usePagination(filteredApplications);

  // KPI Metrics
  const totalApps = applications.length;
  const appliedCount = applications.filter((a) => a.status === 'applied').length;
  const processingCount = applications.filter((a) => a.status === 'processing').length;
  const approvedCount = applications.filter((a) => a.status === 'approved').length;
  const deliveredCount = applications.filter((a) => a.status === 'delivered').length;
  const totalRevenue = applications.reduce((sum, a) => sum + (Number(a.fee) || 0), 0);

  return (
    <>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* KPI Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div style={{ backgroundColor: '#eff6ff', padding: '1rem', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
              <span style={{ fontSize: '0.8rem', color: '#1e40af', fontWeight: 600 }}>कुल अनलाइन आवेदन</span>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#1d4ed8' }}>{totalApps}</div>
            </div>
            <div style={{ backgroundColor: '#fef3c7', padding: '1rem', borderRadius: '10px', border: '1px solid #fde68a' }}>
              <span style={{ fontSize: '0.8rem', color: '#92400e', fontWeight: 600 }}>प्रक्रियामा (Processing)</span>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#b45309' }}>{processingCount + appliedCount}</div>
            </div>
            <div style={{ backgroundColor: '#ecfdf5', padding: '1rem', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
              <span style={{ fontSize: '0.8rem', color: '#065f46', fontWeight: 600 }}>स्वीकृत तथा जारी</span>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#047857' }}>{approvedCount + deliveredCount}</div>
            </div>
            <div style={{ backgroundColor: '#faf5ff', padding: '1rem', borderRadius: '10px', border: '1px solid #e9d5ff' }}>
              <span style={{ fontSize: '0.8rem', color: '#6b21a8', fontWeight: 600 }}>संकलित राजस्व दस्तुर</span>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#7e22ce' }}>रु. {totalRevenue.toLocaleString()}</div>
            </div>
          </div>

          {/* Queue Filter Controls */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: 'white',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <Filter size={16} color="#64748b" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155' }}>अवस्था:</span>
              {[
                { id: 'all', label: 'सबै' },
                { id: 'applied', label: 'नयाँ प्राप्त' },
                { id: 'processing', label: 'प्रक्रियामा' },
                { id: 'approved', label: 'स्वीकृत' },
                { id: 'delivered', label: 'जारी / वितरण' },
              ].map((st) => {
                const isStActive = statusFilter === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatusFilter(st.id)}
                    style={{
                      padding: '0.35rem 0.85rem',
                      borderRadius: '9999px',
                      border: isStActive ? '1px solid #2563eb' : '1px solid #e2e8f0',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      backgroundColor: isStActive ? '#2563eb' : '#f8fafc',
                      color: isStActive ? '#ffffff' : '#475569',
                      boxShadow: isStActive ? '0 2px 6px rgba(37, 99, 235, 0.25)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {st.label}
                  </button>
                );
              })}

              <div style={{ marginLeft: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155' }}>वडा:</span>
                <select
                  value={wardFilter}
                  onChange={(e) => setWardFilter(e.target.value)}
                  style={{ padding: '0.35rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                >
                  <option value="all">सबै वडाहरू (१-८)</option>
                  {getTenantWardNumbers().map((w) => (
                    <option key={w} value={String(w)}>
                      वडा नं. {w}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={fetchApplications}
              disabled={isLoadingApplications}
              style={{
                padding: '0.4rem 0.85rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                backgroundColor: 'white',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <RefreshCw size={14} className={isLoadingApplications ? 'spinner' : ''} />
              <span>ताजा गर्नुहोस्</span>
            </button>
          </div>

          {/* Applications Table */}
          <div style={{ backgroundColor: 'white', borderRadius: '10px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>टोकन / आवेदन नं.</th>
                  <th style={{ padding: '0.75rem 1rem' }}>निवेदकको नाम र सम्पर्क</th>
                  <th style={{ padding: '0.75rem 1rem' }}>सेवाको किसिम</th>
                  <th style={{ padding: '0.75rem 1rem' }}>वडा</th>
                  <th style={{ padding: '0.75rem 1rem' }}>दस्तुर</th>
                  <th style={{ padding: '0.75rem 1rem' }}>अवस्था</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>कारबाही</th>
                </tr>
              </thead>
              <tbody>
                {appsPagination.paginatedItems.map((app) => (
                  <tr key={app.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 700, color: '#0284c7' }}>
                      {app.applicationNo}
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 400 }}>
                        {new Date(app.createdAt).toLocaleDateString('ne-NP')}
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <strong style={{ color: '#0f172a' }}>{app.applicantName}</strong>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{app.applicantPhone || '-'}</div>
                    </td>
                    <td style={{ padding: '0.75rem 1rem', color: '#334155' }}>
                      {app.purpose || app.serviceType}
                    </td>
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>वडा नं. {app.wardNumber || '३'}</td>
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 700, color: '#16a34a' }}>
                      रु. {app.fee || 0}
                    </td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <span
                        style={{
                          fontSize: '0.74rem',
                          padding: '0.2rem 0.6rem',
                          borderRadius: '9999px',
                          backgroundColor:
                            app.status === 'delivered'
                              ? '#ecfdf5'
                              : app.status === 'approved'
                              ? '#eff6ff'
                              : '#fef3c7',
                          color:
                            app.status === 'delivered'
                              ? '#047857'
                              : app.status === 'approved'
                              ? '#1d4ed8'
                              : '#b45309',
                          fontWeight: 800,
                        }}
                      >
                        {app.status.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => setSelectedAppForDetail(app)}
                          style={{
                            padding: '0.35rem 0.65rem',
                            borderRadius: '4px',
                            border: '1px solid #cbd5e1',
                            backgroundColor: 'white',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          विवरण / रुजु
                        </button>

                        <button
                          onClick={() => {
                            const tpl = getTemplateForService(app.formData?.formatId, app.serviceType);
                            setSelectedTemplateForPreview({
                              template: tpl,
                              applicantData: app,
                              isOfficialIssued: true,
                            });
                          }}
                          style={{
                            padding: '0.35rem 0.65rem',
                            borderRadius: '4px',
                            border: 'none',
                            backgroundColor: '#0284c7',
                            color: 'white',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                          }}
                        >
                          <Printer size={12} />
                          <span>पत्र प्रिन्ट</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
</div>
          <Pagination
            currentPage={appsPagination.currentPage}
            totalPages={appsPagination.totalPages}
            totalItems={appsPagination.totalItems}
            pageSize={appsPagination.pageSize}
            startIndex={appsPagination.startIndex}
            endIndex={appsPagination.endIndex}
            onPageChange={appsPagination.setCurrentPage}
            onPageSizeChange={appsPagination.setPageSize}
          />
          </div>
        </div>

      {selectedAppForDetail && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '14px',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              padding: '1.5rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  आवेदन विवरण तथा कागजात रुजु
                </h3>
                <span style={{ fontSize: '0.8rem', color: '#0284c7', fontWeight: 700 }}>
                  टोकन: {selectedAppForDetail.applicationNo} | वडा नं. {selectedAppForDetail.wardNumber}
                </span>
              </div>
              <button
                onClick={() => setSelectedAppForDetail(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.86rem', marginBottom: '1rem' }}>
              <div><span style={{ color: '#64748b' }}>निवेदकको नाम:</span> <strong>{selectedAppForDetail.applicantName}</strong></div>
              <div><span style={{ color: '#64748b' }}>सम्पर्क:</span> {selectedAppForDetail.applicantPhone || '-'}</div>
              <div><span style={{ color: '#64748b' }}>दस्तुर:</span> <strong>रु. {selectedAppForDetail.fee || 0}</strong></div>
              <div><span style={{ color: '#64748b' }}>दर्ता मिति:</span> {new Date(selectedAppForDetail.createdAt).toLocaleDateString('ne-NP')}</div>
            </div>

            <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.84rem' }}>
              <strong>सिफारिसको प्रयोजन / विवरण:</strong>
              <p style={{ margin: '0.25rem 0 0', color: '#334155' }}>
                {selectedAppForDetail.purpose || selectedAppForDetail.remarks}
              </p>
            </div>

            {/* Dynamic details from formData */}
            {selectedAppForDetail.formData && (
              <div style={{ backgroundColor: '#eff6ff', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.82rem' }}>
                <strong style={{ color: '#1d4ed8' }}>अनलाइन फारम विवरण (Dynamic Form Submission):</strong>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.4rem' }}>
                  {Object.entries(selectedAppForDetail.formData)
                    .filter(([k]) => !['familyMembers', 'formatId', 'formatCode'].includes(k))
                    .map(([k, val]: any) => (
                      <div key={k}>
                        <span style={{ color: '#64748b' }}>{k}:</span> <strong>{String(val)}</strong>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Uploaded Documents */}
            {selectedAppForDetail.documents && selectedAppForDetail.documents.length > 0 && (
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: '0.5rem', color: '#0f172a' }}>
                  संलग्न कागजातहरू (Uploaded Documents):
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {selectedAppForDetail.documents.map((doc: any, i: number) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        backgroundColor: '#f0fdf4',
                        padding: '0.5rem 0.75rem',
                        borderRadius: '6px',
                        border: '1px solid #bbf7d0',
                        fontSize: '0.82rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Paperclip size={14} color="#16a34a" />
                        <strong>{doc.type}</strong>: {doc.fileName}
                      </div>
                      <span style={{ color: '#16a34a', fontWeight: 700 }}>✓ रुजु गर्न योग्य</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ward Officer Actions */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  disabled={isUpdatingStatus}
                  onClick={() => handleUpdateStatus(selectedAppForDetail.id, 'processing', 'कागजात रुजु भई प्रक्रियामा राखिएको')}
                  style={{
                    padding: '0.45rem 0.85rem',
                    borderRadius: '6px',
                    backgroundColor: '#fef3c7',
                    border: '1px solid #fde68a',
                    color: '#b45309',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  रुजु भयो (Mark Processing)
                </button>

                <button
                  disabled={isUpdatingStatus}
                  onClick={() => handleUpdateStatus(selectedAppForDetail.id, 'approved', 'वडा अध्यक्ष / अधिकृतबाट स्वीकृत भएको')}
                  style={{
                    padding: '0.45rem 0.85rem',
                    borderRadius: '6px',
                    backgroundColor: '#dcfce7',
                    border: '1px solid #86efac',
                    color: '#15803d',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  स्वीकृत गर्नुहोस् (Approve)
                </button>

                <button
                  disabled={isUpdatingStatus}
                  onClick={() => handleUpdateStatus(selectedAppForDetail.id, 'delivered', 'आधिकारिक सिफारिस पत्र जारी गरिएको')}
                  style={{
                    padding: '0.45rem 0.85rem',
                    borderRadius: '6px',
                    backgroundColor: '#2563eb',
                    border: 'none',
                    color: 'white',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  सिफारिस जारी (Deliver)
                </button>
              </div>

              <button
                onClick={() => {
                  const tpl = getTemplateForService(selectedAppForDetail.formData?.formatId, selectedAppForDetail.serviceType);
                  setSelectedTemplateForPreview({
                    template: tpl,
                    applicantData: selectedAppForDetail,
                    isOfficialIssued: true,
                  });
                }}
                style={{
                  padding: '0.45rem 1rem',
                  borderRadius: '6px',
                  backgroundColor: '#0284c7',
                  border: 'none',
                  color: 'white',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <Printer size={14} />
                <span>आधिकारिक सिफारिस पत्र प्रिन्ट</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </>
  );
};

export default ApplicationsManagementTab;

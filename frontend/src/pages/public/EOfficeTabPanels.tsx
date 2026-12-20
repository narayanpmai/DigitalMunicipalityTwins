import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  QrCode,
  Search,
  Send,
} from 'lucide-react';
import { Pagination } from '../../components/common/Pagination';
import {
  FILE_STATUS_LABELS,
  TIPPANI_STATUS_LABELS,
  type BranchSummaryItem,
  type DigitalSignature,
  type EOfficeFileItem,
  type FileMovement,
  type Tippani,
} from './eofficeTypes';

interface PaginationSlice<T> {
  paginatedItems: T[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  startIndex: number;
  endIndex: number;
  setCurrentPage: (p: number) => void;
  setPageSize: (s: number) => void;
}

interface EOfficeMovementsTabProps {
  loading: boolean;
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  filteredMovements: FileMovement[];
  movementPagination: PaginationSlice<FileMovement>;
  onAcknowledge: (id: string) => void;
}

export const EOfficeMovementsTab: React.FC<EOfficeMovementsTabProps> = ({
  loading,
  searchTerm,
  setSearchTerm,
  filteredMovements,
  movementPagination,
  onAcknowledge,
}) => (
  <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
    <div
      style={{
        padding: '13px 16px',
        borderBottom: '1px solid #e2e8f0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
      }}
    >
      <div style={{ position: 'relative', minWidth: '260px', flex: 1 }}>
        <Search
          size={15}
          style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
        />
        <input
          type="text"
          placeholder="फाइल नं, विषय, शाखा वा पठाउने/पाउने अधिकृत खोज्नुहोस्..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            padding: '7px 12px 7px 34px',
            borderRadius: '7px',
            border: '1px solid #cbd5e1',
            fontSize: '13px',
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      </div>
      <div style={{ fontSize: '13px', color: '#64748b' }}>
        {loading ? 'लोड हुँदैछ...' : <>कुल अभिलेख: <strong>{filteredMovements.length}</strong></>}
      </div>
    </div>

    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
        <thead style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0' }}>
          <tr>
            <th style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 700 }}>फाइल नं / विषय</th>
            <th style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 700 }}>पठाउने फाँट / कर्मचारी</th>
            <th style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 700 }}>हस्तान्तरित अधिकृत</th>
            <th style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 700 }}>अनुरोध कार्य</th>
            <th style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 700 }}>कैफियत / टिप्पणी</th>
            <th style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 700 }}>मिति र अवस्था</th>
          </tr>
        </thead>
        <tbody>
          {filteredMovements.length === 0 ? (
            <tr>
              <td colSpan={6} style={{ padding: '44px', textAlign: 'center', color: '#475569', fontWeight: 600 }}>
                कुनै फाइल चालचलन अभिलेख फेला परेन। माथिको <strong>“नयाँ फाइल चालचलन (Dispatch)”</strong> बाट फाइल पठाउन सक्नुहुन्छ।
              </td>
            </tr>
          ) : (
            movementPagination.paginatedItems.map((m) => (
              <tr key={m.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ fontWeight: 800, color: '#19478C' }}>{m.file_no || 'FILE'}</div>
                  <div style={{ fontSize: '12.5px', color: '#334155', maxWidth: '250px' }}>{m.file_subject}</div>
                  {m.current_branch && (
                    <span
                      style={{
                        display: 'inline-block',
                        marginTop: '4px',
                        fontSize: '11.5px',
                        background: '#EFF6FF',
                        color: '#19478C',
                        border: '1px solid #BFDBFE',
                        padding: '1px 7px',
                        borderRadius: '6px',
                        fontWeight: 700,
                      }}
                    >
                      हालको शाखा: {m.current_branch}
                    </span>
                  )}
                </td>
                <td style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 600 }}>
                  <div>{m.from_employee_id}</div>
                  {m.from_branch && (
                    <div style={{ fontSize: '11.5px', color: '#475569', marginTop: '2px' }}>शाखा: {m.from_branch}</div>
                  )}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 700, color: '#0F172A' }}>
                    <ArrowRight size={13} style={{ color: '#2460B9' }} /> {m.to_employee_id}
                  </span>
                  {m.to_branch && (
                    <div style={{ fontSize: '11.5px', color: '#19478C', fontWeight: 700, marginTop: '2px' }}>
                      लक्ष्य शाखा: {m.to_branch}
                    </div>
                  )}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span
                    style={{
                      background: '#F1F5F9',
                      color: '#1E293B',
                      border: '1px solid #E2E8F0',
                      padding: '3px 9px',
                      borderRadius: '6px',
                      fontSize: '11.5px',
                      fontWeight: 600,
                    }}
                  >
                    {m.action_requested}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', color: '#334155', maxWidth: '300px', fontSize: '12.5px' }}>
                  {m.remarks || '—'}
                </td>
                <td style={{ padding: '12px 16px', color: '#475569', fontSize: '12px' }}>
                  <div>{m.dispatched_at ? new Date(m.dispatched_at).toLocaleString('ne-NP') : '—'}</div>
                  {m.is_read ? (
                    <span
                      style={{
                        display: 'inline-block',
                        marginTop: '4px',
                        fontSize: '11.5px',
                        color: '#047857',
                        background: '#ECFDF5',
                        padding: '1px 7px',
                        borderRadius: '999px',
                        fontWeight: 700,
                      }}
                    >
                      ✓ बुझिलिइएको
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAcknowledge(m.id)}
                      style={{
                        marginTop: '4px',
                        padding: '3px 9px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        borderRadius: '6px',
                        border: '1px solid #2460B9',
                        background: '#EFF6FF',
                        color: '#19478C',
                        cursor: 'pointer',
                      }}
                    >
                      बुझिलिनुहोस्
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
      currentPage={movementPagination.currentPage}
      totalPages={movementPagination.totalPages}
      totalItems={movementPagination.totalItems}
      pageSize={movementPagination.pageSize}
      startIndex={movementPagination.startIndex}
      endIndex={movementPagination.endIndex}
      onPageChange={movementPagination.setCurrentPage}
      onPageSizeChange={movementPagination.setPageSize}
    />
  </div>
);

interface EOfficeBranchesTabProps {
  branchSummary: BranchSummaryItem[];
  selectedBranchFilter: string;
  onSelectBranchFilter: (branchName: string) => void;
  filteredBranchFiles: EOfficeFileItem[];
  branchFilePagination: PaginationSlice<EOfficeFileItem>;
  onDispatchFromSelectedBranch: () => void;
  onForwardFile: (f: EOfficeFileItem) => void;
}

export const EOfficeBranchesTab: React.FC<EOfficeBranchesTabProps> = ({
  branchSummary,
  selectedBranchFilter,
  onSelectBranchFilter,
  filteredBranchFiles,
  branchFilePagination,
  onDispatchFromSelectedBranch,
  onForwardFile,
}) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))', gap: '12px' }}>
      {branchSummary.map((bs) => {
        const isSelected = selectedBranchFilter === bs.branchName;
        return (
          <div
            key={bs.branchId}
            onClick={() => onSelectBranchFilter(isSelected ? 'all' : bs.branchName)}
            style={{
              background: isSelected ? '#EFF6FF' : '#FFFFFF',
              borderRadius: '12px',
              padding: '14px 16px',
              border: isSelected ? '2px solid #2460B9' : '1px solid #E2E8F0',
              borderLeft: isSelected ? '4px solid #DC143C' : '4px solid #2460B9',
              cursor: 'pointer',
              boxShadow: isSelected ? '0 4px 12px rgba(36, 96, 185, 0.14)' : '0 1px 4px rgba(15,23,42,0.04)',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
              <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '14px', lineHeight: 1.35 }}>
                {bs.branchName}
              </div>
              {bs.unreadCount > 0 && (
                <span
                  style={{
                    background: '#DC143C',
                    color: '#FFFFFF',
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {bs.unreadCount} नयाँ
                </span>
              )}
            </div>
            <div style={{ fontSize: '12.5px', color: '#334155', marginTop: '5px' }}>
              <strong style={{ color: '#19478C' }}>प्रमुख:</strong> {bs.headEmployeeName || 'तोकिएको छैन'}
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '10px', fontSize: '12px', fontWeight: 700, flexWrap: 'wrap' }}>
              <span style={{ background: '#EFF6FF', color: '#19478C', border: '1px solid #BFDBFE', padding: '2px 8px', borderRadius: '6px' }}>
                हाल फाइल: {bs.activeFilesCount}
              </span>
              <span style={{ background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0', padding: '2px 8px', borderRadius: '6px' }}>
                आएका: {bs.incomingMovementsCount}
              </span>
              <span style={{ background: '#F8FAFC', color: '#334155', border: '1px solid #E2E8F0', padding: '2px 8px', borderRadius: '6px' }}>
                पठाइएका: {bs.outgoingMovementsCount}
              </span>
            </div>
          </div>
        );
      })}
    </div>

    <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
      <div
        style={{
          padding: '14px 18px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>
            {selectedBranchFilter === 'all'
              ? 'सबै शाखामा रहेका डिजिटल फाइलहरू'
              : `${selectedBranchFilter} — सम्बन्धित/आएका फाइलहरू`}
          </h3>
          <div style={{ fontSize: '12px', color: '#64748b' }}>
            यस शाखामा हाल रहेका फाइल र सम्बन्धित चालचलन अभिलेख
          </div>
        </div>
        <button
          type="button"
          onClick={onDispatchFromSelectedBranch}
          style={{
            padding: '8px 15px',
            borderRadius: '8px',
            border: 'none',
            background: '#2460B9',
            color: '#FFFFFF',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Send size={14} /> यो शाखाबाट फाइल पठाउनुहोस्
        </button>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', textAlign: 'left' }}>
          <thead style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0' }}>
            <tr>
              <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700 }}>फाइल नं.</th>
              <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700 }}>विषय</th>
              <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700 }}>उत्पत्ति शाखा</th>
              <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700 }}>हाल रहेको शाखा</th>
              <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700 }}>हालको जिम्मेवार अधिकृत</th>
              <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700 }}>अवस्था</th>
              <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700, textAlign: 'right' }}>कार्य</th>
            </tr>
          </thead>
          <tbody>
            {filteredBranchFiles.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '38px', textAlign: 'center', color: '#64748b', fontWeight: 600 }}>
                  यस शाखामा हाल कुनै डिजिटल फाइल फेला परेन। माथिको <strong>“+ नयाँ डिजिटल फाइल”</strong> बाट फाइल खोल्न सक्नुहुन्छ।
                </td>
              </tr>
            ) : (
              branchFilePagination.paginatedItems.map((f) => {
                const st = FILE_STATUS_LABELS[f.status] || { label: f.status, bg: '#ECFDF5', color: '#047857' };
                return (
                  <tr key={f.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 800, color: '#19478C' }}>{f.file_no}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#0F172A' }}>{f.subject}</td>
                    <td style={{ padding: '10px 14px', color: '#334155' }}>{f.created_by_branch || '—'}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span
                        style={{
                          background: '#EFF6FF',
                          color: '#19478C',
                          border: '1px solid #BFDBFE',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: 700,
                        }}
                      >
                        {f.current_branch || f.created_by_branch || '—'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#1E293B' }}>{f.current_owner_id || '—'}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span
                        style={{
                          background: st.bg,
                          color: st.color,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                        }}
                      >
                        {st.label}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => onForwardFile(f)}
                        style={{
                          padding: '4px 11px',
                          borderRadius: '6px',
                          border: '1px solid #2460B9',
                          background: '#EFF6FF',
                          color: '#19478C',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        अगाडि पठाउनुहोस् →
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        currentPage={branchFilePagination.currentPage}
        totalPages={branchFilePagination.totalPages}
        totalItems={branchFilePagination.totalItems}
        pageSize={branchFilePagination.pageSize}
        startIndex={branchFilePagination.startIndex}
        endIndex={branchFilePagination.endIndex}
        onPageChange={branchFilePagination.setCurrentPage}
        onPageSizeChange={branchFilePagination.setPageSize}
      />
    </div>
  </div>
);

interface EOfficeTippaniTabProps {
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  filteredTippanis: Tippani[];
  tippaniPagination: PaginationSlice<Tippani>;
  onSign: (id: string) => void;
  onVerify: (id: string) => void;
  onOpenPrint: (t: Tippani) => void;
}

export const EOfficeTippaniTab: React.FC<EOfficeTippaniTabProps> = ({
  searchTerm,
  setSearchTerm,
  filteredTippanis,
  tippaniPagination,
  onSign,
  onVerify,
  onOpenPrint,
}) => (
  <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
    <div
      style={{
        padding: '14px 18px',
        borderBottom: '1px solid #e2e8f0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
      }}
    >
      <div>
        <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 800, color: '#0f172a' }}>
          डिजिटल टिप्पणी तथा कार्यपालिका निर्णय आदेश
        </h3>
      </div>
      <div style={{ position: 'relative', minWidth: '240px', maxWidth: '340px', flex: 1 }}>
        <Search
          size={15}
          style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
        />
        <input
          type="text"
          placeholder="टिप्पणी नं., विषय वा अधिकृत खोज्नुहोस्..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            padding: '7px 12px 7px 34px',
            borderRadius: '7px',
            border: '1px solid #cbd5e1',
            fontSize: '13px',
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      </div>
    </div>

    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
        <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <tr>
            <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 700 }}>टिप्पणी नं.</th>
            <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 700 }}>विषय</th>
            <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 700 }}>उठाउने अधिकृत</th>
            <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 700 }}>अवस्था</th>
            <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 700 }}>डिजिटल हस्ताक्षर र प्रिन्ट</th>
          </tr>
        </thead>
        <tbody>
          {filteredTippanis.length === 0 ? (
            <tr>
              <td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontWeight: 600 }}>
                कुनै टिप्पणी फेला परेन। माथिको <strong>“+ नयाँ टिप्पणी उठाउनुहोस्”</strong> बाट टिप्पणी सिर्जना गर्नुहोस्।
              </td>
            </tr>
          ) : (
            tippaniPagination.paginatedItems.map((t) => {
              const st = TIPPANI_STATUS_LABELS[t.status] || { label: t.status, bg: '#FFFBEB', color: '#D97706' };
              return (
                <tr key={t.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: '#1e40af' }}>{t.tippani_no}</td>
                  <td style={{ padding: '12px 16px', color: '#0f172a', fontWeight: 600 }}>{t.subject}</td>
                  <td style={{ padding: '12px 16px', color: '#475569' }}>{t.initiated_by}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span
                      style={{
                        background: st.bg,
                        color: st.color,
                        padding: '3px 10px',
                        borderRadius: '12px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                      }}
                    >
                      {st.label}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      {t.status !== 'Approved' ? (
                        <button
                          type="button"
                          onClick={() => onSign(t.id)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '5px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            background: '#2460B9',
                            color: '#fff',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <KeyRound size={12} /> डिजिटल सहि गर्नुहोस्
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onVerify(t.id)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            border: '1px solid #10b981',
                            background: '#ecfdf5',
                            color: '#059669',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <CheckCircle2 size={12} /> प्रमाणित सहि हेर्नुहोस्
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenPrint(t)}
                        title="QR कोड सहितको आधिकारिक टिप्पणी–आदेश हेर्नुहोस् वा प्रिन्ट गर्नुहोस्"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          background: '#ffffff',
                          color: '#0f172a',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <QrCode size={12} /> हेर्नुहोस् / QR प्रिन्ट
                      </button>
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
      currentPage={tippaniPagination.currentPage}
      totalPages={tippaniPagination.totalPages}
      totalItems={tippaniPagination.totalItems}
      pageSize={tippaniPagination.pageSize}
      startIndex={tippaniPagination.startIndex}
      endIndex={tippaniPagination.endIndex}
      onPageChange={tippaniPagination.setCurrentPage}
      onPageSizeChange={tippaniPagination.setPageSize}
    />
  </div>
);

interface EOfficeSignaturesTabProps {
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  filteredSignatures: DigitalSignature[];
  signaturePagination: PaginationSlice<DigitalSignature>;
  onVerify: (docId: string) => void;
}

export const EOfficeSignaturesTab: React.FC<EOfficeSignaturesTabProps> = ({
  searchTerm,
  setSearchTerm,
  filteredSignatures,
  signaturePagination,
  onVerify,
}) => (
  <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
    <div
      style={{
        padding: '14px 18px',
        borderBottom: '1px solid #e2e8f0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
      }}
    >
      <div>
        <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 800, color: '#0f172a' }}>
          डिजिटल हस्ताक्षर तथा सुरक्षा प्रमाणीकरण अभिलेख
        </h3>
        <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#64748b' }}>
          नेपाल डिजिटल हस्ताक्षर तथा प्रमाणीकरण नियमावली बमोजिम सुरक्षित SHA-256 डिजिटल सहिहरूको आधिकारिक अभिलेख
        </p>
      </div>
      <div style={{ position: 'relative', minWidth: '240px', maxWidth: '340px', flex: 1 }}>
        <Search
          size={15}
          style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
        />
        <input
          type="text"
          placeholder="कागजात आईडी वा हस्ताक्षरकर्ता खोज्नुहोस्..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            padding: '7px 12px 7px 34px',
            borderRadius: '7px',
            border: '1px solid #cbd5e1',
            fontSize: '13px',
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      </div>
    </div>

    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
        <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <tr>
            <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 700 }}>प्रमाणित कागजात</th>
            <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 700 }}>कागजात प्रकार</th>
            <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 700 }}>डिजिटल हस्ताक्षरकर्ता</th>
            <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 700 }}>प्रमाणपत्र थम्बप्रिन्ट (SHA-256)</th>
            <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 700 }}>हस्ताक्षर मिति</th>
            <th style={{ padding: '12px 16px', color: '#475569', fontWeight: 700 }}>प्रमाणीकरण</th>
          </tr>
        </thead>
        <tbody>
          {filteredSignatures.length === 0 ? (
            <tr>
              <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontWeight: 600 }}>
                कुनै डिजिटल हस्ताक्षर अभिलेख फेला परेन।
              </td>
            </tr>
          ) : (
            signaturePagination.paginatedItems.map((s) => (
              <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: '#1e40af' }}>{s.document_id}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span
                    style={{
                      background: s.document_type === 'TIPPANI' ? '#EFF6FF' : '#ECFDF5',
                      color: s.document_type === 'TIPPANI' ? '#19478C' : '#047857',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontWeight: 700,
                    }}
                  >
                    {s.document_type}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: '#0f172a' }}>{s.signed_by}</td>
                <td style={{ padding: '12px 16px' }}>
                  <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', color: '#334155' }}>
                    {s.cert_thumbprint ? `${s.cert_thumbprint.slice(0, 23)}...` : 'N/A'}
                  </code>
                </td>
                <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '12px' }}>
                  {s.signed_at ? new Date(s.signed_at).toLocaleString('ne-NP') : '—'}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <button
                    type="button"
                    onClick={() => onVerify(s.document_id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: '1px solid #10b981',
                      background: '#ecfdf5',
                      color: '#059669',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <CheckCircle2 size={12} /> रुजु / प्रमाणीकरण
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
    <Pagination
      currentPage={signaturePagination.currentPage}
      totalPages={signaturePagination.totalPages}
      totalItems={signaturePagination.totalItems}
      pageSize={signaturePagination.pageSize}
      startIndex={signaturePagination.startIndex}
      endIndex={signaturePagination.endIndex}
      onPageChange={signaturePagination.setCurrentPage}
      onPageSizeChange={signaturePagination.setPageSize}
    />
  </div>
);

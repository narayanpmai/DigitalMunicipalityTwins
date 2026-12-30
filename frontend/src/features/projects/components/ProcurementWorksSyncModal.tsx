import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  Download,
  FolderGit2,
  Loader2,
  RefreshCw,
  Search,
  FileCheck2,
  X,
} from 'lucide-react';
import {
  actionPlansApi,
  type SyncWorksToProjectsResponse,
  type WorksIncludeScope,
  type WorksSyncCandidate,
} from '../../../api/actionPlans';
import { useFiscalYear } from '../../../context/FiscalYearContext';

const NEP_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNepaliNum = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => NEP_DIGITS[Number(d)]);

const formatAmt = (amt: number): string => {
  const v = Number(amt || 0);
  return v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export interface ProcurementWorksSyncModalProps {
  isOpen: boolean;
  initialFiscalYear?: string;
  onClose: () => void;
  onSuccess: (res: SyncWorksToProjectsResponse) => void;
}

export const ProcurementWorksSyncModal: React.FC<ProcurementWorksSyncModalProps> = ({
  isOpen,
  initialFiscalYear,
  onClose,
  onSuccess,
}) => {
  const { fiscalYears, activeFiscalYear } = useFiscalYear();
  const defaultFy =
    initialFiscalYear && initialFiscalYear !== 'all'
      ? initialFiscalYear
      : activeFiscalYear || fiscalYears[0]?.name || '२०८३/०८४';

  const [selectedFY, setSelectedFY] = useState<string>(defaultFy);
  const [includeScope, setIncludeScope] = useState<WorksIncludeScope>('all_works');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'synced'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFY(defaultFy);
      setIncludeScope('all_works');
      setSelectedIds([]);
      setErrorMsg(null);
    }
  }, [isOpen, defaultFy]);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['works-sync-candidates', selectedFY, includeScope],
    queryFn: () => actionPlansApi.getWorksCandidates(selectedFY, includeScope),
    enabled: isOpen,
  });

  const candidates: WorksSyncCandidate[] = data?.items || [];

  const filteredCandidates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return candidates.filter((item) => {
      if (statusFilter === 'pending' && item.alreadySyncedToProject) return false;
      if (statusFilter === 'synced' && !item.alreadySyncedToProject) return false;
      if (!q) return true;
      return (
        (item.programTitle || '').toLowerCase().includes(q) ||
        (item.subHeadNo || '').toLowerCase().includes(q) ||
        (item.branchName || '').toLowerCase().includes(q) ||
        (item.sourceOfFund || '').toLowerCase().includes(q) ||
        (item.packageNo || '').toLowerCase().includes(q)
      );
    });
  }, [candidates, searchTerm, statusFilter]);

  const pendingFiltered = useMemo(
    () => filteredCandidates.filter((c) => !c.alreadySyncedToProject),
    [filteredCandidates]
  );

  const allPendingSelected =
    pendingFiltered.length > 0 && pendingFiltered.every((c) => selectedIds.includes(c.id));

  const toggleSelectAllPending = () => {
    if (allPendingSelected) {
      const pendingSet = new Set(pendingFiltered.map((c) => c.id));
      setSelectedIds((prev) => prev.filter((id) => !pendingSet.has(id)));
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...pendingFiltered.map((c) => c.id)]))
      );
    }
  };

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const syncMutation = useMutation({
    mutationFn: (payload: { planIds?: string[]; syncAll?: boolean }) =>
      actionPlansApi.syncWorksToProjects({
        ...payload,
        fiscalYear: selectedFY,
        includeScope,
      }),
    onSuccess: (res) => {
      setErrorMsg(null);
      setSelectedIds([]);
      refetch();
      onSuccess(res);
    },
    onError: (err: any) => {
      setErrorMsg(err?.response?.data?.detail || err?.message || 'निर्माण योजना तान्दा त्रुटि भयो।');
    },
  });

  if (!isOpen) return null;

  const fyOptions = Array.from(
    new Set([defaultFy, ...(fiscalYears || []).map((f) => f.name)].filter(Boolean))
  );

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1350,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '1080px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.28)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0F4C81 0%, #1E3A8A 100%)',
            color: '#FFFFFF',
            padding: '1.15rem 1.45rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: 'rgba(255,255,255,0.18)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FolderGit2 size={21} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
                वार्षिक कार्ययोजना / खरिद योजनाबाट भौतिक निर्माण (Works) तान्नुहोस्
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.77rem', color: '#DBEAFE' }}>
                रु. १० लाखमाथिका ठेक्का/e-GP तथा रु. १० लाख मुनिका उपभोक्ता समिति निर्माण योजना सबैलाई स्वतः फिल्ड म्यापिङसहित दर्ता गर्नुहोस्
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              borderRadius: '8px',
              color: '#FFFFFF',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* KPI Strip + Filter Toolbar */}
        <div
          style={{
            padding: '1rem 1.4rem',
            borderBottom: '1px solid #E2E8F0',
            backgroundColor: '#F8FAFC',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.6rem' }}>
            <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #BFDBFE', borderLeft: '4px solid #0F4C81', borderRadius: '10px', padding: '0.55rem 0.8rem' }}>
              <div style={{ fontSize: '0.7rem', color: '#475569', fontWeight: 700 }}>कुल निर्माण योजना (Works)</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A' }}>{toNepaliNum(data?.totalCandidates ?? 0)} वटा</div>
            </div>
            <div style={{ backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', borderLeft: '4px solid #059669', borderRadius: '10px', padding: '0.55rem 0.8rem' }}>
              <div style={{ fontSize: '0.7rem', color: '#065F46', fontWeight: 700 }}>पहिले नै दर्ता भइसकेका</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#065F46' }}>{toNepaliNum(data?.alreadySyncedCount ?? 0)} वटा</div>
            </div>
            <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderLeft: '4px solid #D97706', borderRadius: '10px', padding: '0.55rem 0.8rem' }}>
              <div style={{ fontSize: '0.7rem', color: '#92400E', fontWeight: 700 }}>तान्न बाँकी योजना</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#92400E' }}>{toNepaliNum(data?.pendingSyncCount ?? 0)} वटा</div>
            </div>
            <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #CBD5E1', borderLeft: '4px solid #7C3AED', borderRadius: '10px', padding: '0.55rem 0.8rem' }}>
              <div style={{ fontSize: '0.7rem', color: '#475569', fontWeight: 700 }}>कुल अनुमानित बजेट</div>
              <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0F172A' }}>रु. {formatAmt(data?.totalBudgetNpr ?? 0)}</div>
            </div>
          </div>

          {/* Scope Switcher Pills (All Active Works vs >10L/e-GP vs <10L UC Works) */}
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              {
                key: 'all_works' as WorksIncludeScope,
                label: `सबै भौतिक निर्माण (${toNepaliNum(data?.totalAllActiveWorks ?? data?.totalCandidates ?? 0)})`,
              },
              {
                key: 'included_only' as WorksIncludeScope,
                label: `खरिद योजना समावेश (>१० लाख / e-GP) (${toNepaliNum(data?.includedWorksCount ?? 0)})`,
              },
              {
                key: 'pending_only' as WorksIncludeScope,
                label: `रु. १० लाख मुनि / उपभोक्ता समिति (${toNepaliNum(data?.pendingReviewWorksCount ?? 0)})`,
              },
            ].map((sc) => {
              const active = includeScope === sc.key;
              return (
                <button
                  key={sc.key}
                  type="button"
                  onClick={() => {
                    setIncludeScope(sc.key);
                    setSelectedIds([]);
                  }}
                  style={{
                    padding: '0.4rem 0.8rem',
                    borderRadius: '999px',
                    border: active ? '1.5px solid #0F4C81' : '1px solid #CBD5E1',
                    backgroundColor: active ? '#0F4C81' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#334155',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              value={selectedFY}
              onChange={(e) => {
                setSelectedFY(e.target.value);
                setSelectedIds([]);
              }}
              style={{
                padding: '0.45rem 0.7rem',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '0.82rem',
                fontWeight: 700,
                backgroundColor: '#FFFFFF',
                color: '#0F172A',
              }}
            >
              {fyOptions.map((fy) => (
                <option key={fy} value={fy}>आ.व. {fy}</option>
              ))}
              <option value="all">सबै आर्थिक वर्ष</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              style={{
                padding: '0.45rem 0.7rem',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '0.82rem',
                fontWeight: 600,
                backgroundColor: '#FFFFFF',
                color: '#0F172A',
              }}
            >
              <option value="all">सबै स्थिति</option>
              <option value="pending">तान्न बाँकी मात्र</option>
              <option value="synced">पहिले नै दर्ता भइसकेका</option>
            </select>

            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
              <input
                type="text"
                placeholder="योजनाको नाम, उपशीर्षक, स्रोत वा शाखा खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.45rem 0.7rem 0.45rem 2rem',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.82rem',
                  backgroundColor: '#FFFFFF',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => refetch()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '0.45rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#334155',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={13} /> ताजा गर्नुहोस्
            </button>
          </div>

          {errorMsg && (
            <div style={{ padding: '0.6rem 0.85rem', borderRadius: '8px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontSize: '0.8rem', fontWeight: 700 }}>
              {errorMsg}
            </div>
          )}
        </div>

        {/* Table Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0.85rem 1.4rem' }}>
          {isLoading ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
              <Loader2 size={24} className="animate-spin" style={{ margin: '0 auto 0.5rem' }} />
              <div>वार्षिक खरिद योजनाबाट निर्माण कार्य सूची लोड हुँदैछ...</div>
            </div>
          ) : filteredCandidates.length === 0 ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px dashed #CBD5E1', color: '#64748B' }}>
              यस आर्थिक वर्ष ({selectedFY}) का लागि वार्षिक खरिद योजनामा समावेश निर्माण कार्य (`Works`) योजना भेटिएनन्।
              <div style={{ fontSize: '0.77rem', marginTop: '0.35rem', color: '#475569' }}>
                पहिले <strong>/app/action-plans</strong> मा बजेटबुक Excel अपलोड वा नियम ८(१) स्वतः वर्गीकरण चलाउनुहोस्।
              </div>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#F1F5F9', borderBottom: '2px solid #CBD5E1', color: '#1E293B' }}>
                  <th style={{ padding: '0.6rem 0.5rem', width: '36px', textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={allPendingSelected}
                      disabled={pendingFiltered.length === 0}
                      onChange={toggleSelectAllPending}
                      title="तान्न बाँकी सबै छान्नुहोस्"
                    />
                  </th>
                  <th style={{ padding: '0.6rem 0.5rem', textAlign: 'left' }}>निर्माण योजना / कार्यक्रम</th>
                  <th style={{ padding: '0.6rem 0.5rem', width: '72px', textAlign: 'center' }}>उपशीर्षक</th>
                  <th style={{ padding: '0.6rem 0.5rem', width: '72px', textAlign: 'center' }}>वडा</th>
                  <th style={{ padding: '0.6rem 0.5rem', width: '140px', textAlign: 'left' }}>कार्यान्वयन विधि (मार्फत)</th>
                  <th style={{ padding: '0.6rem 0.5rem', width: '120px', textAlign: 'right' }}>बजेट (रु.)</th>
                  <th style={{ padding: '0.6rem 0.5rem', width: '150px', textAlign: 'center' }}>दर्ता स्थिति</th>
                </tr>
              </thead>
              <tbody>
                {filteredCandidates.map((item) => {
                  const isSynced = item.alreadySyncedToProject;
                  const checked = selectedIds.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: '1px solid #E2E8F0',
                        backgroundColor: isSynced ? '#F0FDF4' : checked ? '#EFF6FF' : '#FFFFFF',
                      }}
                    >
                      <td style={{ padding: '0.55rem 0.5rem', textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          disabled={isSynced}
                          checked={isSynced || checked}
                          onChange={() => toggleItem(item.id)}
                        />
                      </td>
                      <td style={{ padding: '0.55rem 0.5rem' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{item.programTitle}</div>
                        <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '2px' }}>
                          {item.branchName} • {item.sourceOfFund || 'आन्तरिक स्रोत'}
                          {item.packageNo ? ` • प्याकेज: ${item.packageNo}` : ''}
                        </div>
                      </td>
                      <td style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 700, color: '#0F4C81' }}>
                        {item.subHeadNo || '-'}
                      </td>
                      <td style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontWeight: 600 }}>
                        {item.wardNumber ? `वडा ${toNepaliNum(item.wardNumber)}` : 'पालिका'}
                      </td>
                      <td style={{ padding: '0.55rem 0.5rem' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 7px',
                            borderRadius: '6px',
                            backgroundColor: '#E0F2FE',
                            color: '#0369A1',
                            fontWeight: 700,
                            fontSize: '0.72rem',
                          }}
                        >
                          {item.mappedMarfat}
                        </span>
                      </td>
                      <td style={{ padding: '0.55rem 0.5rem', textAlign: 'right', fontWeight: 800, color: '#047857', fontVariantNumeric: 'tabular-nums' }}>
                        {formatAmt(item.annualBudgetNpr)}
                      </td>
                      <td style={{ padding: '0.55rem 0.5rem', textAlign: 'center' }}>
                        {isSynced ? (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                backgroundColor: '#DCFCE7',
                                color: '#166534',
                                border: '1px solid #86EFAC',
                                fontSize: '0.71rem',
                                fontWeight: 800,
                              }}
                            >
                              <CheckCircle2 size={11} /> पहिले नै दर्ता ✓
                            </span>
                            {item.linkedProjectCode && (
                              <span style={{ fontSize: '0.75rem', color: '#475569', fontFamily: 'monospace' }}>
                                {item.linkedProjectCode}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              backgroundColor: '#FEF3C7',
                              color: '#92400E',
                              fontSize: '0.71rem',
                              fontWeight: 700,
                            }}
                          >
                            तान्न बाँकी
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer Actions */}
        <div
          style={{
            padding: '0.9rem 1.4rem',
            borderTop: '1px solid #E2E8F0',
            backgroundColor: '#F8FAFC',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.65rem',
          }}
        >
          <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 600 }}>
            छानिएका योजना: <strong style={{ color: '#0F4C81' }}>{toNepaliNum(selectedIds.length)}</strong> • तान्न बाँकी: <strong style={{ color: '#B45309' }}>{toNepaliNum(data?.pendingSyncCount ?? 0)}</strong>
          </div>

          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#334155',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              बन्द गर्नुहोस्
            </button>

            {(data?.pendingSyncCount ?? 0) > 0 && (
              <button
                type="button"
                disabled={syncMutation.isPending}
                onClick={() => syncMutation.mutate({ syncAll: true })}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '0.5rem 1.05rem',
                  borderRadius: '8px',
                  border: '1px solid #059669',
                  backgroundColor: '#ECFDF5',
                  color: '#065F46',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                <FileCheck2 size={14} />
                {syncMutation.isPending ? 'सिङ्क हुँदैछ...' : `सबै बाँकी (${toNepaliNum(data?.pendingSyncCount ?? 0)}) तान्नुहोस्`}
              </button>
            )}

            <button
              type="button"
              disabled={selectedIds.length === 0 || syncMutation.isPending}
              onClick={() => syncMutation.mutate({ planIds: selectedIds })}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '0.5rem 1.15rem',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: selectedIds.length === 0 ? '#94A3B8' : '#0F4C81',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: selectedIds.length === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              <Download size={14} />
              {syncMutation.isPending
                ? 'दर्ता हुँदैछ...'
                : `छानिएका (${toNepaliNum(selectedIds.length)}) निर्माण योजना तान्नुहोस्`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

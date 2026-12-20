import React, { useState, useMemo, useEffect, lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  FileSpreadsheet,
  Layers,
  Map as MapIcon,
  Plus,
  Search,
  ShieldCheck,
  Table as TableIcon,
} from 'lucide-react';
import {
  demographicsApi,
  type HouseholdRecord,
} from '../../../api/demographics';
import { exportHouseholdsToExcel } from '../utils/householdExcelUtils';
import { useTenant } from '../../../context/TenantContext';
import { useWardScope } from '../../../utils/wardScope';
import {
  WARD_METADATA,
  LOCAL_CROPS_PRESETS,
  LOCAL_LIVESTOCK_PRESETS,
  LOCAL_MACHINERY_OPTIONS,
  type HazardAssessmentInput,
  evaluateHazardRisk,
} from './household-registry/constants';
import { PublicSubmitSuccessModal } from './household-registry/PublicSubmitSuccessModal';
import { AdminVerifyModal } from './household-registry/AdminVerifyModal';
import { WardFilterTabs } from './household-registry/WardFilterTabs';
import { HouseholdKpiRow } from './household-registry/HouseholdKpiRow';
import { HouseholdGisMapPanel } from './household-registry/HouseholdGisMapPanel';
import { HouseholdRegistryTable } from './household-registry/HouseholdRegistryTable';

const HouseholdMembersDrawer = lazy(() =>
  import('./HouseholdMembersDrawer').then((m) => ({ default: m.HouseholdMembersDrawer })),
);
const DigitalHousePlateModal = lazy(() =>
  import('./DigitalHousePlateModal').then((m) => ({ default: m.DigitalHousePlateModal })),
);
const ImportHouseholdsModal = lazy(() =>
  import('./household-registry/ImportHouseholdsModal').then((m) => ({ default: m.ImportHouseholdsModal })),
);
const CreateHouseholdModal = lazy(() =>
  import('./household-registry/CreateHouseholdModal').then((m) => ({ default: m.CreateHouseholdModal })),
);
const HouseholdDetailsModal = lazy(() =>
  import('./household-registry/HouseholdDetailsModal').then((m) => ({ default: m.HouseholdDetailsModal })),
);
const EditHouseholdModal = lazy(() =>
  import('./household-registry/EditHouseholdModal').then((m) => ({ default: m.EditHouseholdModal })),
);

export {
  LOCAL_CROPS_PRESETS,
  LOCAL_LIVESTOCK_PRESETS,
  LOCAL_MACHINERY_OPTIONS,
  type HazardAssessmentInput,
  evaluateHazardRisk,
};

export interface HouseholdRegistryTabProps {
  isPublicMode?: boolean;
  initialRiskFilter?: string;
}

export const HouseholdRegistryTab: React.FC<HouseholdRegistryTabProps> = ({
  isPublicMode: propIsPublicMode,
  initialRiskFilter: propInitialRiskFilter,
}) => {
  const location = useLocation();
  const isPublicMode =
    propIsPublicMode !== undefined
      ? propIsPublicMode
      : !location.pathname.startsWith('/app');
  const { settings, tenantId } = useTenant();
  const palikaName = settings?.palika_name || 'पालिका';

  const defaultCenter = useMemo<[number, number]>(() => {
    const t = `${settings?.palika_name || ''} ${palikaName || ''} ${tenantId || ''}`.toLowerCase();
    if (t.includes('रामेछाप') || t.includes('ramechhap')) return [27.326, 86.135];
    if (t.includes('गौशाला') || t.includes('gaushala')) return [26.9667, 85.8333];
    if (t.includes('बेनिघाट') || t.includes('benighat')) return [27.8182, 84.7645];
    if (t.includes('खाँडादेवी') || t.includes('khadadevi')) return [27.5458, 85.9872];
    if (t.includes('गल्छी') || t.includes('galchhi')) return [27.8000, 85.0000];
    if (t.includes('मेलम्ची') || t.includes('melamchi')) return [27.8300, 85.5800];
    if (t.includes('हेलम्बु') || t.includes('helambu')) return [27.9736, 85.6425];
    return [27.915, 85.615];
  }, [settings?.palika_name, palikaName, tenantId]);

  const queryClient = useQueryClient();
  const { assignedWard, isWardScopedUser, wardLabel } = useWardScope();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWard, setSelectedWard] = useState<string>(
    isWardScopedUser && assignedWard ? String(assignedWard) : 'all',
  );
  const [selectedRisk, setSelectedRisk] = useState<string>(propInitialRiskFilter || 'all');

  useEffect(() => {
    if (isWardScopedUser && assignedWard) {
      setSelectedWard(String(assignedWard));
    }
  }, [isWardScopedUser, assignedWard]);

  useEffect(() => {
    if (propInitialRiskFilter) {
      setSelectedRisk(propInitialRiskFilter);
    }
  }, [propInitialRiskFilter]);

  const [adminStatusFilter, setAdminStatusFilter] = useState<string>(isPublicMode ? 'approved' : 'all');
  const [viewMode, setViewMode] = useState<'split' | 'map' | 'table'>('split');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const [publicSubmitSuccess, setPublicSubmitSuccess] = useState<{ matrixHouseNo: string } | null>(null);
  const [verifyingHouse, setVerifyingHouse] = useState<HouseholdRecord | null>(null);
  const [verifyRemarks, setVerifyRemarks] = useState('');
  const [viewingHouse, setViewingHouse] = useState<HouseholdRecord | null>(null);
  const [drawerHouse, setDrawerHouse] = useState<HouseholdRecord | null>(null);
  const [plateHouse, setPlateHouse] = useState<HouseholdRecord | null>(null);
  const [isStandardizing, setIsStandardizing] = useState(false);
  const [editTarget, setEditTarget] = useState<{
    house: HouseholdRecord;
    initialTab: 'basic' | 'family' | 'agriculture' | 'waste';
  } | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [relocateRequest, setRelocateRequest] = useState<{ id: string; nonce: number } | null>(null);

  const openEditModal = (
    house: HouseholdRecord,
    initialTab: 'basic' | 'family' | 'agriculture' | 'waste' = 'basic',
  ) => {
    if (isPublicMode) {
      toast.error(
        '🔒 यो सार्वजनिक नागरिक अवलोकन पोर्टल हो। घरधुरी विवरण सम्पादन गर्न पालिका कर्मचारी/प्रशासक लगइन आवश्यक पर्दछ।',
      );
      return;
    }
    setEditTarget({ house, initialTab });
  };

  const triggerGpsRelocation = (houseId: string) => {
    setViewMode('map');
    setRelocateRequest({ id: houseId, nonce: Date.now() });
  };

  const hasAuthToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('p5_token'));
  const shouldFetchHouseholds = !isPublicMode || hasAuthToken;

  const {
    data: households = [],
    isLoading,
    isError: isHouseholdsError,
    error: householdsError,
    refetch: refetchHouseholds,
  } = useQuery<HouseholdRecord[]>({
    queryKey: ['demographics-households', adminStatusFilter, isPublicMode, hasAuthToken],
    queryFn: () =>
      demographicsApi.getHouseholds(
        undefined,
        undefined,
        isPublicMode ? 'approved' : adminStatusFilter !== 'all' ? adminStatusFilter : undefined,
      ),
    enabled: shouldFetchHouseholds,
    retry: (failureCount, err: any) => {
      const status = err?.response?.status;
      if (status === 401 || status === 403) return false;
      return failureCount < 2;
    },
  });

  const householdsErrStatus = (householdsError as any)?.response?.status;
  const isHouseholdsAuthRequired =
    (isPublicMode && !hasAuthToken) || householdsErrStatus === 401 || householdsErrStatus === 403;

  const { data: lgStats } = useQuery({
    queryKey: ['demographics-lg-stats', tenantId],
    queryFn: () => demographicsApi.getLgStats(),
  });

  const { data: matrixSummary } = useQuery({
    queryKey: ['demographics-household-matrix-summary', tenantId],
    queryFn: () => demographicsApi.getHouseholdMatrixSummary(),
    staleTime: 5 * 60 * 1000,
  });

  const {
    data: mapPoints = [],
    isLoading: isMapLoading,
    isError: isMapError,
    refetch: refetchMapPoints,
  } = useQuery<any[]>({
    queryKey: ['demographics-households-map-points', selectedWard, selectedRisk, adminStatusFilter, isPublicMode],
    queryFn: () =>
      demographicsApi.getHouseholdMapPoints(
        selectedWard !== 'all' ? Number(selectedWard) : undefined,
        selectedRisk !== 'all' ? selectedRisk : undefined,
        isPublicMode ? 'approved' : adminStatusFilter !== 'all' ? adminStatusFilter : undefined,
      ),
    retry: (failureCount, err: any) => {
      const status = err?.response?.status;
      if (status === 401 || status === 403) return false;
      return failureCount < 2;
    },
  });

  const { data: wardBoundariesGeoJson } = useQuery<any>({
    queryKey: ['demographics-ward-boundaries', tenantId],
    queryFn: () => demographicsApi.getWardBoundaries(),
    staleTime: 10 * 60 * 1000,
  });

  const { data: palikaBoundaryGeoJson } = useQuery<any>({
    queryKey: ['demographics-municipality-boundary', tenantId],
    queryFn: () => demographicsApi.getMunicipalityBoundary(),
    staleTime: 10 * 60 * 1000,
  });

  const verifyMutation = useMutation({
    mutationFn: ({ id, status, remarks }: { id: string; status: 'approved' | 'rejected'; remarks?: string }) =>
      demographicsApi.verifyHousehold(id, status, remarks),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
      queryClient.invalidateQueries({ queryKey: ['demographics-households-map-points'] });
      setVerifyingHouse(null);
      setVerifyRemarks('');
      if (updated.verificationStatus === 'approved') {
        toast.success(
          `घरधुरी "${updated.householdName}" सफलतापूर्वक स्वीकृत (Approved) गरियो! अब यो सार्वजनिक पोर्टलमा Read-Only मोडमा देखिनेछ।`,
        );
      } else {
        toast.error(`घरधुरी "${updated.householdName}" अस्वीकृत (Rejected) गरियो।`);
      }
    },
    onError: (err: any) => {
      toast.error(`प्रमाणीकरण कार्य असफल: ${err.message || 'त्रुटि'}`);
    },
  });

  const filteredList = useMemo(() => {
    return households.filter((h) => {
      if (selectedWard !== 'all' && String(h.wardNumber) !== selectedWard) return false;
      if (selectedRisk !== 'all' && (h.riskLevel || '').toLowerCase() !== selectedRisk.toLowerCase()) return false;
      if (!isPublicMode && adminStatusFilter !== 'all' && h.verificationStatus !== adminStatusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const mMtx = (h.matrixHouseNo || '').toLowerCase().includes(q);
        const mLegacy = (h.legacyHouseNo || '').toLowerCase().includes(q);
        const mFormer = (h.formerVdc || '').toLowerCase().includes(q);
        const mCitizen = (h.citizenshipNo || '').toLowerCase().includes(q);
        const mParcel = (h.cadastralParcelNo || '').toLowerCase().includes(q);
        const mHead = (h.householdName || '').toLowerCase().includes(q);
        const mTole = (h.tole || '').toLowerCase().includes(q);
        const mPhone = (h.contactPhone || '').toLowerCase().includes(q);
        if (!mMtx && !mLegacy && !mFormer && !mCitizen && !mHead && !mTole && !mPhone && !mParcel) return false;
      }
      return true;
    });
  }, [households, selectedWard, selectedRisk, searchTerm, adminStatusFilter, isPublicMode]);

  const handleExportRecords = () => {
    if (!households || households.length === 0) {
      toast.error('निर्यात गर्न कुनै घरधुरी लगत फेला परेन। कृपया पहिले नयाँ डाटा आयात गर्नुहोस्।');
      return;
    }
    const exportList = filteredList.length > 0 ? filteredList : households;
    exportHouseholdsToExcel(exportList);
  };

  const pendingCount = useMemo(() => households.filter((h) => h.verificationStatus === 'pending').length, [households]);
  const approvedCount = useMemo(
    () => households.filter((h) => !h.verificationStatus || h.verificationStatus === 'approved').length,
    [households],
  );
  const rejectedCount = useMemo(() => households.filter((h) => h.verificationStatus === 'rejected').length, [households]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedWard, selectedRisk, searchTerm, pageSize]);

  const totalPages = pageSize === 0 ? 1 : Math.ceil(filteredList.length / pageSize) || 1;
  const paginatedList = useMemo(() => {
    if (pageSize === 0) return filteredList;
    const start = (currentPage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, currentPage, pageSize]);

  const wardCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    if (households.length > 0) {
      households.forEach((h) => {
        const w = String(h.wardNumber);
        counts[w] = (counts[w] || 0) + 1;
      });
      return counts;
    }
    if (Array.isArray(matrixSummary?.wardSummary)) {
      matrixSummary.wardSummary.forEach((w) => {
        if (w.wardNo > 0) {
          counts[String(w.wardNo)] = w.households || 0;
        }
      });
    }
    return counts;
  }, [households, matrixSummary]);

  const totalWardsCount = useMemo(() => Number(settings?.total_wards) || 8, [settings?.total_wards]);

  const dynamicWards = useMemo(() => {
    const tStr = `${settings?.palika_name || ''} ${palikaName || ''} ${tenantId || ''}`.toLowerCase();
    const isPanchpokhari = tStr.includes('पाँचपोखरी') || tStr.includes('panchpokhari');
    const allCount =
      households.length > 0
        ? households.length
        : (lgStats?.totalHouseholds ?? matrixSummary?.totalHouseholds ?? 0);

    let baseWards: { id: string; name: string }[] = [];
    if (wardBoundariesGeoJson?.features?.length) {
      baseWards = [...wardBoundariesGeoJson.features]
        .map((f: any) => {
          const p = f?.properties || {};
          const wNo = Number(p.ward_no ?? p.ward_number ?? p.WARD ?? 0);
          return {
            wNo,
            id: String(wNo),
            name: p.ward_name || p.name || `वडा नं. ${wNo}`,
          };
        })
        .filter((w) => Number.isInteger(w.wNo) && w.wNo > 0)
        .sort((a, b) => a.wNo - b.wNo)
        .map(({ id, name }) => ({ id, name }));
    }
    if (!baseWards.length && isPanchpokhari) {
      baseWards = WARD_METADATA;
    } else if (!baseWards.length) {
      baseWards = Array.from({ length: totalWardsCount }, (_, i) => ({
        id: String(i + 1),
        name: `वडा नं. ${i + 1}`,
      }));
    }

    if (isWardScopedUser && assignedWard) {
      const own = baseWards.find((w) => w.id === String(assignedWard));
      return [
        own
          ? { ...own, count: wardCounts[own.id] || allCount }
          : { id: String(assignedWard), name: wardLabel || `वडा नं. ${assignedWard}`, count: allCount },
      ];
    }

    return [
      { id: 'all', name: `सबै वडा (१-${baseWards.length || totalWardsCount})`, count: allCount },
      ...baseWards.map((w) => ({
        ...w,
        count: wardCounts[w.id] || 0,
      })),
    ];
  }, [
    households,
    wardCounts,
    wardBoundariesGeoJson,
    settings?.total_wards,
    settings?.palika_name,
    palikaName,
    tenantId,
    totalWardsCount,
    isWardScopedUser,
    assignedWard,
    wardLabel,
    lgStats?.totalHouseholds,
    matrixSummary?.totalHouseholds,
  ]);

  const handleStandardizeCodes = async () => {
    setIsStandardizing(true);
    try {
      const res = await demographicsApi.standardizeCodes(false);
      toast.success(`सफलतापूर्वक ${res.updated} वटा घरधुरीको सरकारी म्याट्रिक्स नं. तथा Google Plus Code अद्यावधिक गरियो!`);
      queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
      queryClient.invalidateQueries({ queryKey: ['demographics-lg-stats'] });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'म्याट्रिक्स कोड सिङ्क गर्न सकिएन।');
    } finally {
      setIsStandardizing(false);
    }
  };

  const totalCount = households.length;
  const totalPopCount = useMemo(
    () =>
      households.reduce(
        (sum, h) =>
          sum +
          (Array.isArray(h.familyMembers) && h.familyMembers.length > 1
            ? h.familyMembers.length
            : Number(h.familySize || h.meta?.familySize || h.familyMembers?.length || 1)),
        0,
      ),
    [households],
  );
  const seniorTotalCount = useMemo(
    () => households.reduce((s, h) => s + Number(h.seniorCitizenCount || h.meta?.seniorCitizenCount || 0), 0),
    [households],
  );
  const disabilityTotalCount = useMemo(
    () => households.reduce((s, h) => s + Number(h.disabilityCount || 0), 0),
    [households],
  );
  const socialSecurityTotalCount = useMemo(
    () => households.reduce((s, h) => s + Number(h.socialSecurityCount || 0), 0),
    [households],
  );
  const tmpCodesRemaining = useMemo(
    () => households.filter((h) => !h.matrixHouseNo || h.matrixHouseNo.startsWith('TMP-')).length,
    [households],
  );
  const highRiskCount = useMemo(
    () =>
      households.length > 0
        ? households.filter((h) => h.riskLevel === 'high').length
        : mapPoints.filter((p: any) => p.riskLevel === 'high').length,
    [households, mapPoints],
  );
  const medRiskCount = useMemo(
    () =>
      households.length > 0
        ? households.filter((h) => h.riskLevel === 'medium').length
        : mapPoints.filter((p: any) => p.riskLevel === 'medium').length,
    [households, mapPoints],
  );
  const lowRiskCount = useMemo(() => {
    const baseTotal = households.length > 0 ? totalCount : mapPoints.length;
    return Math.max(0, baseTotal - highRiskCount - medRiskCount);
  }, [households.length, totalCount, mapPoints.length, highRiskCount, medRiskCount]);

  const totalRegistryCount = lgStats?.totalHouseholds ?? matrixSummary?.totalHouseholds ?? 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Unified Header & Action Bar */}
      <div
        data-gov-hero="true"
        style={{
          background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
          border: '1px solid #3B76CC',
          borderLeft: '4px solid #10b981',
          borderRadius: '12px',
          padding: '1.05rem 1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.85rem',
          color: '#ffffff',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem', flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800, color: '#ffffff' }}>
              {palikaName}: आधिकारिक घरधुरी म्याट्रिक्स लगत तथा GIS नक्साङ्कन
            </h3>
            <span
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                color: '#6ee7b7',
                border: '1px solid rgba(16, 185, 129, 0.5)',
                padding: '0.15rem 0.55rem',
                borderRadius: '20px',
                fontSize: '0.73rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block' }}></span>
              {(totalCount || totalRegistryCount).toLocaleString('ne-NP')} घरधुरी
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '0.79rem', color: '#DBEAFE' }}>
            आधिकारिक घर नं., GPS निर्देशाङ्क, पारिवारिक लगत र विपद् जोखिम स्तर।
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ display: 'flex', backgroundColor: 'rgba(15, 23, 42, 0.28)', borderRadius: '8px', padding: '3px', border: '1px solid rgba(255,255,255,0.28)' }}>
            {[
              { id: 'split' as const, label: 'विभाजित', icon: <Layers size={14} /> },
              { id: 'map' as const, label: 'नक्सा', icon: <MapIcon size={14} /> },
              { id: 'table' as const, label: 'तालिका', icon: <TableIcon size={14} /> },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.38rem 0.7rem',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: viewMode === mode.id ? '#10b981' : 'transparent',
                  color: viewMode === mode.id ? '#ffffff' : '#EFF6FF',
                  fontWeight: 600,
                  fontSize: '0.79rem',
                  cursor: 'pointer',
                }}
              >
                {mode.icon} {mode.label}
              </button>
            ))}
          </div>

          {!isPublicMode && (
            <>
              <button
                type="button"
                onClick={handleExportRecords}
                title="वर्तमान लगत तालिकालाई एक्सेल (.xlsx) मा निर्यात गर्नुहोस्"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                  border: '1px solid rgba(255, 255, 255, 0.4)',
                  color: '#ffffff',
                  padding: '0.42rem 0.8rem',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                }}
              >
                <FileSpreadsheet size={14} /> एक्सेल निर्यात
              </button>

              {!isWardScopedUser && (
                <button
                  type="button"
                  onClick={() => setIsImportOpen(true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    backgroundColor: 'rgba(16, 185, 129, 0.2)',
                    border: '1px solid #10b981',
                    color: '#a7f3d0',
                    padding: '0.42rem 0.85rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                  }}
                >
                  <FileSpreadsheet size={14} /> एक्सेल आयात
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              backgroundColor: '#f59e0b',
              color: '#0f172a',
              fontWeight: 700,
              padding: '0.42rem 0.9rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.82rem',
            }}
          >
            <Plus size={15} /> नयाँ घरधुरी दर्ता
          </button>
        </div>
      </div>

      {isPublicMode && (
        <div
          style={{
            backgroundColor: 'rgba(30, 41, 59, 0.8)',
            border: '1px solid #3b82f6',
            borderRadius: '10px',
            padding: '0.75rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <ShieldCheck size={22} color="#60a5fa" />
            <div>
              <div style={{ fontWeight: 700, color: '#93c5fd', fontSize: '0.88rem' }}>
                नागरिक खुला पोर्टल (Public Citizen Access) — 🔒 Read-Only मोड
              </div>
              <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                मात्र <strong style={{ color: '#86efac' }}>प्रमाणित (Approved)</strong> घरधुरी लगत यहाँ देखिन्छ। नयाँ घरधुरी नोंदन गर्न तलिनो बटन थिच्नुहोस्। वडा कार्यालय / एडमिनले स्वीकृत गरेपछि मात्र यो लगत सार्वजनिक देखिनेछ।
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              fontWeight: 700,
              padding: '0.5rem 1.1rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.82rem',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.4)',
            }}
          >
            <Plus size={15} /> + नयाँ घरधुरी दर्ता फाराम (अनलाइन Form)
          </button>
        </div>
      )}

      <HouseholdKpiRow
        isPublicMode={isPublicMode}
        pendingCount={pendingCount}
        approvedCount={approvedCount}
        rejectedCount={rejectedCount}
        totalHouseholdsCount={households.length}
        adminStatusFilter={adminStatusFilter}
        onSelectAdminStatus={(status) => {
          setAdminStatusFilter(status);
          setCurrentPage(1);
        }}
        kpiValues={{
          totalHouseholds: lgStats?.totalHouseholds ?? totalCount,
          totalPopulation: lgStats?.totalPopulation ?? totalPopCount,
          seniorCitizens: lgStats?.seniorCitizensCount ?? seniorTotalCount,
          disability: lgStats?.disabilityCount ?? disabilityTotalCount,
          socialSecurity: lgStats?.socialSecurityCount ?? socialSecurityTotalCount,
        }}
      />

      <WardFilterTabs
        wards={dynamicWards}
        selectedWard={selectedWard}
        onSelectWard={setSelectedWard}
        isWardScopedUser={isWardScopedUser}
        assignedWard={assignedWard}
        wardLabel={wardLabel}
        totalScopedCount={households.length}
      />

      {/* Filter Bar */}
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #E2E8F0',
          borderRadius: '12px',
          padding: '0.85rem 1rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.75rem',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', flex: 1 }}>
          <div style={{ position: 'relative', minWidth: '240px', flex: 1 }}>
            <Search size={16} color="#64748B" style={{ position: 'absolute', left: '10px', top: '11px' }} />
            <input
              type="text"
              placeholder="म्याट्रिक्स नं., घरमूली नाम, फोन वा टोल खोज्नुहोस्..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem 0.5rem 2.1rem',
                backgroundColor: '#F8FAFC',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                color: '#0F172A',
                fontSize: '0.86rem',
              }}
            />
          </div>

          <select
            aria-label="विपद् जोखिम स्तर छनोट"
            value={selectedRisk}
            onChange={(e) => setSelectedRisk(e.target.value)}
            style={{
              padding: '0.5rem 0.75rem',
              backgroundColor: '#F8FAFC',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              color: '#0F172A',
              fontSize: '0.86rem',
              fontWeight: 600,
            }}
          >
            <option value="all">सबै जोखिम स्तर</option>
            <option value="high">उच्च जोखिम: पहिरो ({highRiskCount.toLocaleString('ne-NP')})</option>
            <option value="medium">मध्यम जोखिम: नदी तटीय ({medRiskCount.toLocaleString('ne-NP')})</option>
            <option value="low">न्यून / सुरक्षित ({lowRiskCount.toLocaleString('ne-NP')})</option>
          </select>
        </div>

        {(searchTerm || (!isWardScopedUser && selectedWard !== 'all') || selectedRisk !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setSelectedWard(isWardScopedUser && assignedWard ? String(assignedWard) : 'all');
              setSelectedRisk('all');
            }}
            style={{
              padding: '0.45rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#F1F5F9',
              color: '#334155',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            फिल्टर हटाउनुहोस्
          </button>
        )}
      </div>

      <HouseholdGisMapPanel
        viewMode={viewMode}
        defaultCenter={defaultCenter}
        selectedWard={selectedWard}
        searchTerm={searchTerm}
        isPublicMode={isPublicMode}
        households={households}
        mapPoints={mapPoints}
        isMapLoading={isMapLoading}
        isMapError={isMapError}
        refetchMapPoints={refetchMapPoints}
        wardBoundariesGeoJson={wardBoundariesGeoJson}
        palikaBoundaryGeoJson={palikaBoundaryGeoJson}
        lowRiskCount={lowRiskCount}
        medRiskCount={medRiskCount}
        highRiskCount={highRiskCount}
        onSelectWard={setSelectedWard}
        onOpenEditHouse={(house) => openEditModal(house)}
        onViewHouseProfile={(house) => setViewingHouse(house)}
        relocateRequest={relocateRequest}
      />

      {viewMode !== 'map' && (
        <HouseholdRegistryTable
          households={households}
          filteredList={filteredList}
          paginatedList={paginatedList}
          isLoading={isLoading}
          isHouseholdsAuthRequired={isHouseholdsAuthRequired}
          isHouseholdsError={isHouseholdsError}
          refetchHouseholds={refetchHouseholds}
          isPublicMode={isPublicMode}
          isWardScopedUser={isWardScopedUser}
          tmpCodesRemaining={tmpCodesRemaining}
          isStandardizing={isStandardizing}
          onStandardizeCodes={handleStandardizeCodes}
          totalRegistryCount={totalRegistryCount}
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          onSelectDrawerHouse={setDrawerHouse}
          onSelectPlateHouse={setPlateHouse}
          onOpenVerifyHouse={(h) => {
            setVerifyingHouse(h);
            setVerifyRemarks('');
          }}
          onOpenEditHouse={(h) => openEditModal(h)}
          onRelocateHouseGps={(h) => triggerGpsRelocation(h.id)}
        />
      )}

      {publicSubmitSuccess && (
        <PublicSubmitSuccessModal
          house={publicSubmitSuccess}
          onClose={() => setPublicSubmitSuccess(null)}
        />
      )}

      {verifyingHouse && (
        <AdminVerifyModal
          house={verifyingHouse}
          remarks={verifyRemarks}
          isPending={verifyMutation.isPending}
          onRemarksChange={setVerifyRemarks}
          onClose={() => setVerifyingHouse(null)}
          onDecision={(status) =>
            verifyMutation.mutate({ id: verifyingHouse.id, status, remarks: verifyRemarks })
          }
        />
      )}

      {viewingHouse && (
        <Suspense fallback={null}>
          <HouseholdDetailsModal
            house={viewingHouse}
            isPublicMode={isPublicMode}
            onClose={() => setViewingHouse(null)}
            onRelocateGps={(h) => {
              setViewingHouse(null);
              triggerGpsRelocation(h.id);
            }}
            onOpenEdit={(h, initialTab) => {
              setViewingHouse(null);
              openEditModal(h, initialTab);
            }}
          />
        </Suspense>
      )}

      {!isPublicMode && editTarget && (
        <Suspense fallback={null}>
          <EditHouseholdModal
            house={editTarget.house}
            initialTab={editTarget.initialTab}
            dynamicWards={dynamicWards}
            isPublicMode={isPublicMode}
            onClose={() => setEditTarget(null)}
            onRelocateGps={(id) => {
              setEditTarget(null);
              triggerGpsRelocation(id);
            }}
          />
        </Suspense>
      )}

      {isImportOpen && (
        <Suspense fallback={null}>
          <ImportHouseholdsModal onClose={() => setIsImportOpen(false)} />
        </Suspense>
      )}

      {isCreateOpen && (
        <Suspense fallback={null}>
          <CreateHouseholdModal
            isPublicMode={isPublicMode}
            households={households}
            onClose={() => setIsCreateOpen(false)}
            onPublicSubmitSuccess={(matrixHouseNo) => setPublicSubmitSuccess({ matrixHouseNo })}
          />
        </Suspense>
      )}

      {drawerHouse && (
        <Suspense fallback={null}>
          <HouseholdMembersDrawer
            household={drawerHouse}
            isPublicMode={isPublicMode}
            onClose={() => setDrawerHouse(null)}
            onOpenPlate={(h) => setPlateHouse(h)}
            onHouseholdUpdated={(updated) => {
              setDrawerHouse(updated);
              queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
              queryClient.invalidateQueries({ queryKey: ['demographics-lg-stats'] });
            }}
          />
        </Suspense>
      )}

      {plateHouse && (
        <Suspense fallback={null}>
          <DigitalHousePlateModal
            household={plateHouse}
            palikaName={palikaName}
            onClose={() => setPlateHouse(null)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default HouseholdRegistryTab;

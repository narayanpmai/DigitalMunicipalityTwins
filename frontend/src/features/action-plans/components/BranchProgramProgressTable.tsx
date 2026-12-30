import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, Search, FileCheck2 } from 'lucide-react';
import type {
  ImplementationStage,
  ProgramProgressRow,
  ReportingUnitType,
} from '../../../api/actionPlans';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';

export const IMPLEMENTATION_STAGE_META: Record<
  ImplementationStage,
  { label: string; bg: string; color: string; border: string }
> = {
  not_started: {
    label: 'सुरु नभएको',
    bg: '#F1F5F9',
    color: '#475569',
    border: '#CBD5E1',
  },
  estimate_design: {
    label: 'लागत अनुमान / डिजाइन',
    bg: '#EEF2FF',
    color: '#3730A3',
    border: '#C7D2FE',
  },
  procurement_contract: {
    label: 'सम्झौता / खरिद',
    bg: '#FEF3C7',
    color: '#92400E',
    border: '#FDE68A',
  },
  ongoing: {
    label: 'कार्यान्वयनमा (चालु)',
    bg: '#DBEAFE',
    color: '#1E40AF',
    border: '#BFDBFE',
  },
  completed: {
    label: 'सम्पन्न / भुक्तानी',
    bg: '#DCFCE7',
    color: '#166534',
    border: '#A7F3D0',
  },
  stalled: {
    label: 'समस्याग्रस्त',
    bg: '#FEE2E2',
    color: '#991B1B',
    border: '#FECACA',
  },
};

export const UNIT_INDICATOR_FIELDS: Record<
  ReportingUnitType,
  {
    title: string;
    subtitle: string;
    accent: string;
    fields: Array<{ key: string; label: string; unit?: string }>;
  }
> = {
  ward: {
    title: 'वडा कार्यालय — व्यावहारिक सेवा प्रवाह सूचक (Ward Service Indicators)',
    subtitle: 'ई-सिफारिस, पञ्जीकरण तथा राजस्व लगतबाट स्वतः तानिएको (आवश्यकताअनुसार परिमार्जन गर्न सकिने)',
    accent: '#0F4C81',
    fields: [
      { key: 'recommendationsCount', label: 'जारी नागरिक सिफारिस संख्या' },
      { key: 'vitalRegistrationsCount', label: 'व्यक्तिगत घटना दर्ता (जन्म/मृत्यु/विवाह)' },
      { key: 'socialSecurityRenewalsCount', label: 'सामाजिक सुरक्षा भत्ता नवीकरण/दर्ता' },
      { key: 'wardRevenueNpr', label: 'वडास्तरीय राजस्व संकलन (रु.)' },
      { key: 'disputesResolvedCount', label: 'मेलमिलाप / विवाद समाधान संख्या' },
      { key: 'wardMeetingsCount', label: 'वडा समिति / सार्वजनिक बैठक संख्या' },
    ],
  },
  health: {
    title: 'स्वास्थ्य चौकी / अस्पताल — मासिक एवं त्रैमासिक स्वास्थ्य सूचक',
    subtitle: 'स्वास्थ्य सेवा प्रवाह तथा औषधि मौज्दातको यथार्थ अवस्था',
    accent: '#E11D48',
    fields: [
      { key: 'opdPatientsCount', label: 'कुल ओपीडी (OPD) बिरामी संख्या' },
      { key: 'safeDeliveriesCount', label: 'सुरक्षित प्रसूति (Birthing) संख्या' },
      { key: 'ancCheckupsCount', label: 'गर्भवती जाँच (ANC) संख्या' },
      { key: 'immunizationCoveragePercent', label: 'नियमित खोप कभरेज (%)' },
      { key: 'essentialMedicinesPercent', label: 'अत्यावश्यक औषधि मौज्दात (%)' },
      { key: 'healthAwarenessCampsCount', label: 'स्वास्थ्य शिविर / सचेतना कार्यक्रम' },
    ],
  },
  livestock: {
    title: 'पशु सेवा शाखा — क्षेत्रगत पशुपन्छी सेवा प्रवाह सूचक',
    subtitle: 'पशु उपचार, खोप, कृत्रिम गर्भाधान र कृषक अनुदान प्रगति',
    accent: '#D97706',
    fields: [
      { key: 'animalTreatmentCount', label: 'पशु उपचार / स्वास्थ्य सेवा संख्या' },
      { key: 'artificialInseminationCount', label: 'कृत्रिम गर्भाधान (AI) संख्या' },
      { key: 'vaccinationDosesCount', label: 'पशुपन्छी खोप सेवा (डोज)' },
      { key: 'livestockInsuranceFarmsCount', label: 'पशु बिमा / फर्म दर्ता संख्या' },
      { key: 'shedImprovementGrantsCount', label: 'गोठ सुधार / सामग्री अनुदान' },
      { key: 'beneficiaryFarmersCount', label: 'प्रत्यक्ष सेवाग्राही कृषक संख्या' },
    ],
  },
  agriculture: {
    title: 'कृषि विकास शाखा — क्षेत्रगत कृषि सेवा प्रवाह सूचक',
    subtitle: 'बीउ/बिरुवा वितरण, सिँचाइ, बाली उपचार र कृषक तालिम प्रगति',
    accent: '#16A34A',
    fields: [
      { key: 'seedSaplingDistributedQty', label: 'उन्नत बीउ / बिरुवा वितरण (के.जी./गोटा)' },
      { key: 'irrigationTunnelSupportCount', label: 'साना सिँचाइ / प्लास्टिक टनेल सहयोग' },
      { key: 'soilCropClinicCount', label: 'माटो परीक्षण / बाली उपचार क्लिनिक' },
      { key: 'farmersTrainingDemoCount', label: 'कृषक तालिम / प्रविधि प्रदर्शनी' },
      { key: 'agriGroupGrantsCount', label: 'कृषि समूह / सहकारी अनुदान संख्या' },
      { key: 'beneficiaryFarmersCount', label: 'प्रत्यक्ष लाभान्वित कृषक संख्या' },
    ],
  },
  education: {
    title: 'शिक्षा, युवा तथा खेलकुद शाखा — शैक्षिक सेवा सूचक',
    subtitle: 'विद्यालय अनुगमन, छात्रवृत्ति, तालिम र IEMIS प्रगति',
    accent: '#2563EB',
    fields: [
      { key: 'schoolMonitoringsCount', label: 'विद्यालय निरीक्षण / अनुगमन पटक' },
      { key: 'teacherTrainingsCount', label: 'शिक्षक तालिम / क्षमता विकास' },
      { key: 'scholarshipStudentsCount', label: 'छात्रवृत्ति प्राप्त विद्यार्थी संख्या' },
      { key: 'iemisUpdatedSchoolsCount', label: 'IEMIS अद्यावधिक विद्यालय संख्या' },
      { key: 'sportsYouthEventsCount', label: 'खेलकुद / अतिरिक्त क्रियाकलाप संख्या' },
      { key: 'beneficiaryStudentsCount', label: 'प्रत्यक्ष लाभान्वित विद्यार्थी संख्या' },
    ],
  },
  infrastructure: {
    title: 'पूर्वाधार / प्राविधिक / खानेपानी शाखा — भौतिक निर्माण सूचक',
    subtitle: 'लागत अनुमान, ठेक्का सम्झौता, सडक/खानेपानी तथा गुणस्तर जाँच',
    accent: '#7C3AED',
    fields: [
      { key: 'estimatesPreparedCount', label: 'लागत अनुमान / डिजाइन सम्पन्न' },
      { key: 'contractsAgreementsCount', label: 'सम्झौता भएका योजना संख्या' },
      { key: 'roadUpgradedKm', label: 'सडक स्तरोन्नति / ढलान (कि.मि.)' },
      { key: 'waterBuildingProgressCount', label: 'खानेपानी / भवन / पुल योजना' },
      { key: 'qualityFieldInspectionsCount', label: 'प्राविधिक नापजाँच / गुणस्तर अनुगमन' },
      { key: 'beneficiaryHouseholdsCount', label: 'लाभान्वित घरधुरी संख्या' },
    ],
  },
  social: {
    title: 'सामाजिक / महिला / रोजगार / पर्यटन शाखा — लक्षित सेवा सूचक',
    subtitle: 'सीप तालिम, लक्षित सहायता, परामर्श तथा समूह परिचालन प्रगति',
    accent: '#DB2777',
    fields: [
      { key: 'skillEmpowermentTrainingsCount', label: 'सीपमूलक तालिम / सशक्तीकरण कार्यक्रम' },
      { key: 'targetedSupportBeneficiaries', label: 'लक्षित वर्ग सहायता प्राप्तकर्ता' },
      { key: 'counselingProtectionCases', label: 'परामर्श / संरक्षण / मेलमिलाप सेवा' },
      { key: 'idCardsSocialSecurityCount', label: 'परिचयपत्र / सामाजिक सुरक्षा सहजीकरण' },
      { key: 'cooperativesGroupsMobilized', label: 'समूह / सहकारी / उद्यमी परिचालन' },
      { key: 'directBeneficiariesCount', label: 'प्रत्यक्ष लाभान्वित नागरिक संख्या' },
    ],
  },
  branch: {
    title: 'प्रशासन / आन्तरिक लेखा / सूचना प्रविधि / सामान्य शाखा सूचक',
    subtitle: 'कार्यालय सञ्चालन, डिजिटल सेवा, अभिलेख व्यवस्थापन र समन्वय सूचक',
    accent: '#059669',
    fields: [
      { key: 'contractsSignedCount', label: 'ठेक्का / सम्झौता / निर्णय संख्या' },
      { key: 'usersCommitteesFormedCount', label: 'समिति / बैठक / अभिमुखीकरण पटक' },
      { key: 'fieldMonitoringsCount', label: 'अनुगमन / लेखापरीक्षण / निरीक्षण' },
      { key: 'publicHearingsCount', label: 'सार्वजनिक सुनुवाइ / सूचना प्रवाह' },
      { key: 'trainingsCampsCount', label: 'तालिम / डिजिटल सहायता / मर्मत' },
      { key: 'beneficiariesServedCount', label: 'प्रत्यक्ष सेवाग्राही / लाभग्राही संख्या' },
    ],
  },
};

export interface ProgramRollupSummary {
  allocatedBudgetNpr: number;
  quarterTargetNpr: number;
  expenditureNpr: number;
  avgPhysicalProgressPercent: number;
  completedCount: number;
  ongoingCount: number;
  notStartedCount: number;
  stalledCount: number;
  activitiesSummaryText: string;
  procurementSummaryText: string;
}

export function computeProgramRollup(rows: ProgramProgressRow[]): ProgramRollupSummary {
  let allocatedBudgetNpr = 0;
  let quarterTargetNpr = 0;
  let expenditureNpr = 0;
  let progSum = 0;
  let completedCount = 0;
  let ongoingCount = 0;
  let notStartedCount = 0;
  let stalledCount = 0;

  const completedTitles: string[] = [];
  const ongoingTitles: string[] = [];
  const procTitles: string[] = [];

  for (const r of rows) {
    allocatedBudgetNpr += Number(r.annualBudgetNpr || 0);
    quarterTargetNpr += Number(r.quarterTargetNpr || 0);
    expenditureNpr += Number(r.expenditureNpr || 0);
    progSum += Number(r.physicalProgressPercent || 0);

    const st = r.implementationStage || 'not_started';
    if (st === 'completed') {
      completedCount += 1;
      if (r.programTitle && completedTitles.length < 5) completedTitles.push(r.programTitle);
    } else if (st === 'stalled') {
      stalledCount += 1;
    } else if (st === 'not_started') {
      notStartedCount += 1;
    } else {
      ongoingCount += 1;
      if (r.programTitle && ongoingTitles.length < 5) ongoingTitles.push(r.programTitle);
      if (st === 'procurement_contract' && r.programTitle && procTitles.length < 5) {
        procTitles.push(r.programTitle);
      }
    }
  }

  const avgPhysicalProgressPercent =
    rows.length > 0 ? Math.round((progSum / rows.length) * 10) / 10 : 0;

  const parts: string[] = [];
  if (completedTitles.length > 0) {
    parts.push(`सम्पन्न कार्यक्रम (${toNepaliDigits(completedCount)}): ${completedTitles.join(', ')}`);
  }
  if (ongoingTitles.length > 0) {
    parts.push(`सञ्चालन/कार्यान्वयनमा (${toNepaliDigits(ongoingCount)}): ${ongoingTitles.join(', ')}`);
  }
  const activitiesSummaryText = parts.join(' । ');
  const procurementSummaryText =
    procTitles.length > 0
      ? `खरिद तथा सम्झौता प्रक्रियामा रहेका कार्यक्रम: ${procTitles.join(', ')}।`
      : '';

  return {
    allocatedBudgetNpr: Math.round(allocatedBudgetNpr),
    quarterTargetNpr: Math.round(quarterTargetNpr),
    expenditureNpr: Math.round(expenditureNpr),
    avgPhysicalProgressPercent,
    completedCount,
    ongoingCount,
    notStartedCount,
    stalledCount,
    activitiesSummaryText,
    procurementSummaryText,
  };
}

const fmtNpr = (val: number): string => {
  const n = Number(val || 0);
  if (n >= 10000000) return `रु. ${toNepaliDigits((n / 10000000).toFixed(2))} करोड`;
  if (n >= 100000) return `रु. ${toNepaliDigits((n / 100000).toFixed(2))} लाख`;
  return `रु. ${toNepaliDigits(Math.round(n).toLocaleString('en-IN'))}`;
};

interface Props {
  unitType: ReportingUnitType;
  programRows: ProgramProgressRow[];
  onChangePrograms: (nextRows: ProgramProgressRow[]) => void;
  unitIndicators: Record<string, number>;
  onChangeIndicators: (nextIndicators: Record<string, number>) => void;
  onApplyRollup?: (summary: ProgramRollupSummary) => void;
  isLoading?: boolean;
  periodMode?: 'monthly' | 'quarterly';
}

export const BranchProgramProgressTable: React.FC<Props> = ({
  unitType,
  programRows,
  onChangePrograms,
  unitIndicators,
  onChangeIndicators,
  onApplyRollup,
  isLoading = false,
  periodMode = 'quarterly',
}) => {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');

  const rollup = useMemo(() => computeProgramRollup(programRows), [programRows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return programRows
      .map((row, idx) => ({ row, idx }))
      .filter(({ row }) => {
        const matchStage = stageFilter === 'all' || row.implementationStage === stageFilter;
        if (!q) return matchStage;
        return (
          matchStage &&
          (row.programTitle.toLowerCase().includes(q) ||
            (row.subHeadNo || '').toLowerCase().includes(q) ||
            (row.sector || '').toLowerCase().includes(q))
        );
      });
  }, [programRows, search, stageFilter]);

  const updateRow = (index: number, patch: Partial<ProgramProgressRow>) => {
    const next = programRows.map((r, i) => {
      if (i !== index) return r;
      const updated = { ...r, ...patch };
      if (patch.implementationStage === 'completed' && Number(updated.physicalProgressPercent || 0) < 100) {
        updated.physicalProgressPercent = 100;
      } else if (
        patch.implementationStage === 'ongoing' &&
        Number(updated.physicalProgressPercent || 0) === 0
      ) {
        updated.physicalProgressPercent = 40;
      } else if (patch.implementationStage === 'not_started') {
        updated.physicalProgressPercent = 0;
      }
      return updated;
    });
    onChangePrograms(next);
  };

  const indicatorConfig = UNIT_INDICATOR_FIELDS[unitType] || UNIT_INDICATOR_FIELDS.branch;
  const finPercent =
    rollup.allocatedBudgetNpr > 0
      ? Math.round((rollup.expenditureNpr / rollup.allocatedBudgetNpr) * 1000) / 10
      : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {/* 1. UNIT-SPECIFIC PRACTICAL INDICATORS */}
      <div
        style={{
          border: '1px solid #E2E8F0',
          borderLeft: `4px solid ${indicatorConfig.accent}`,
          borderRadius: '10px',
          padding: '0.85rem 1rem',
          backgroundColor: '#F8FAFC',
        }}
      >
        <div style={{ marginBottom: '0.6rem' }}>
          <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0F172A' }}>
            {indicatorConfig.title}
          </div>
          <div style={{ fontSize: '0.73rem', color: '#64748B' }}>{indicatorConfig.subtitle}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.55rem' }}>
          {indicatorConfig.fields.map((f) => (
            <div key={f.key}>
              <label style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: '#334155', marginBottom: '2px' }}>
                {f.label}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={unitIndicators[f.key] ?? 0}
                onChange={(e) =>
                  onChangeIndicators({
                    ...unitIndicators,
                    [f.key]: Number(e.target.value || 0),
                  })
                }
                style={{
                  width: '100%',
                  padding: '0.4rem 0.55rem',
                  borderRadius: '7px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.82rem',
                  backgroundColor: '#FFFFFF',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* 2. DYNAMIC PROGRAM & BUDGET IMPLEMENTATION TRACKER */}
      <div
        style={{
          border: '1px solid #CBD5E1',
          borderRadius: '10px',
          padding: '0.85rem 1rem',
          backgroundColor: '#FFFFFF',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.65rem' }}>
          <div>
            <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0F4C81', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileCheck2 size={15} />
              <span>
                चालु आ.व. का बजेट तथा कार्ययोजना कार्यक्रमहरूको कार्यान्वयन अवस्था ({toNepaliDigits(programRows.length)} कार्यक्रम)
              </span>
            </div>
            <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
              हरेक कार्यक्रमको चरण, {periodMode === 'monthly' ? 'यस महिनाको' : 'यस अवधिको'} खर्च र भौतिक प्रगति % अद्यावधिक गर्नुहोस् — कार्ययोजनामा स्वतः सिङ्क हुनेछ।
            </div>
          </div>

          {onApplyRollup && programRows.length > 0 && (
            <button
              type="button"
              onClick={() => onApplyRollup(rollup)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '0.42rem 0.8rem',
                borderRadius: '8px',
                border: '1px solid #059669',
                backgroundColor: '#ECFDF5',
                color: '#065F46',
                fontSize: '0.76rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              <Calculator size={14} />
              <span>कार्यक्रमबाट कुल प्रगति फारममा भर्नुहोस्</span>
            </button>
          )}
        </div>

        {/* Live Stage Summary Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.65rem', fontSize: '0.73rem' }}>
          <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#EFF6FF', color: '#1E40AF', fontWeight: 800 }}>
            कुल बजेट: {fmtNpr(rollup.allocatedBudgetNpr)}
          </span>
          <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#ECFDF5', color: '#065F46', fontWeight: 800 }}>
            खर्च: {fmtNpr(rollup.expenditureNpr)} ({toNepaliDigits(finPercent)}%)
          </span>
          <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#FEF3C7', color: '#92400E', fontWeight: 800 }}>
            औसत भौतिक प्रगति: {toNepaliDigits(rollup.avgPhysicalProgressPercent)}%
          </span>
          <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#DCFCE7', color: '#166534', fontWeight: 700 }}>
            ✓ सम्पन्न: {toNepaliDigits(rollup.completedCount)}
          </span>
          <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#DBEAFE', color: '#1E40AF', fontWeight: 700 }}>
            चालु: {toNepaliDigits(rollup.ongoingCount)}
          </span>
          <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#F1F5F9', color: '#475569', fontWeight: 700 }}>
            सुरु नभएको: {toNepaliDigits(rollup.notStartedCount)}
          </span>
          {rollup.stalledCount > 0 && (
            <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#FEE2E2', color: '#991B1B', fontWeight: 700 }}>
              समस्याग्रस्त: {toNepaliDigits(rollup.stalledCount)}
            </span>
          )}
        </div>

        {/* Search & Filter */}
        {programRows.length > 0 && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.55rem' }}>
            <div style={{ position: 'relative', flex: '1 1 200px' }}>
              <Search size={13} style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="कार्यक्रम वा उपशीर्षक खोज्नुहोस्..."
                style={{ width: '100%', padding: '0.38rem 0.6rem 0.38rem 1.8rem', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.78rem', boxSizing: 'border-box' }}
              />
            </div>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              style={{ padding: '0.38rem 0.65rem', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.78rem', backgroundColor: '#FFFFFF' }}
            >
              <option value="all">सबै अवस्था ({toNepaliDigits(programRows.length)})</option>
              {(Object.keys(IMPLEMENTATION_STAGE_META) as ImplementationStage[]).map((stKey) => (
                <option key={stKey} value={stKey}>
                  {IMPLEMENTATION_STAGE_META[stKey].label}
                </option>
              ))}
            </select>
          </div>
        )}

        {isLoading ? (
          <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.8rem', color: '#64748B' }}>
            शाखा/वडाका कार्यक्रम तथा बजेट विवरण लोड हुँदैछ...
          </div>
        ) : programRows.length === 0 ? (
          <div style={{ padding: '0.9rem', borderRadius: '8px', backgroundColor: '#F8FAFC', border: '1px dashed #CBD5E1', fontSize: '0.78rem', color: '#64748B', textAlign: 'center' }}>
            यस शाखा/वडामा चालु आ.व. का कार्ययोजना कार्यक्रम लिंक भएका छैनन्। माथिको सारांश र सेवा सूचक भरेर पेश गर्न सकिन्छ।
          </div>
        ) : (
          <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
              <thead style={{ position: 'sticky', top: 0, backgroundColor: '#F1F5F9', zIndex: 2 }}>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #CBD5E1' }}>
                  <th style={{ padding: '0.45rem 0.5rem' }}>कार्यक्रम / योजना</th>
                  <th style={{ padding: '0.45rem 0.5rem', textAlign: 'right', whiteSpace: 'nowrap' }}>वार्षिक बजेट</th>
                  <th style={{ padding: '0.45rem 0.5rem', minWidth: '145px' }}>कार्यान्वयन चरण</th>
                  <th style={{ padding: '0.45rem 0.5rem', width: '110px' }}>खर्च (रु.)</th>
                  <th style={{ padding: '0.45rem 0.5rem', width: '75px' }}>प्रगति %</th>
                  <th style={{ padding: '0.45rem 0.5rem', minWidth: '130px' }}>कैफियत / अवस्था</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map(({ row, idx }) => {
                  const stMeta =
                    IMPLEMENTATION_STAGE_META[row.implementationStage as ImplementationStage] ||
                    IMPLEMENTATION_STAGE_META.not_started;
                  return (
                    <tr key={row.actionPlanId || idx} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '0.42rem 0.5rem' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A', lineHeight: 1.35 }}>
                          {row.programTitle}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                          {row.subHeadNo ? `कोड: ${row.subHeadNo} • ` : ''}
                          {row.sector}
                          {row.wardNumber > 0 ? ` • वडा ${toNepaliDigits(row.wardNumber)}` : ''}
                        </div>
                      </td>
                      <td style={{ padding: '0.42rem 0.5rem', textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 700, color: '#0F4C81' }}>
                        {fmtNpr(row.annualBudgetNpr)}
                      </td>
                      <td style={{ padding: '0.42rem 0.5rem' }}>
                        <select
                          value={row.implementationStage || 'not_started'}
                          onChange={(e) => updateRow(idx, { implementationStage: e.target.value })}
                          style={{
                            width: '100%',
                            padding: '0.3rem 0.4rem',
                            borderRadius: '6px',
                            border: `1px solid ${stMeta.border}`,
                            backgroundColor: stMeta.bg,
                            color: stMeta.color,
                            fontWeight: 700,
                            fontSize: '0.73rem',
                          }}
                        >
                          {(Object.keys(IMPLEMENTATION_STAGE_META) as ImplementationStage[]).map((stKey) => (
                            <option key={stKey} value={stKey}>
                              {IMPLEMENTATION_STAGE_META[stKey].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={{ padding: '0.42rem 0.5rem' }}>
                        <input
                          type="number"
                          min="0"
                          value={row.expenditureNpr ?? 0}
                          onChange={(e) => updateRow(idx, { expenditureNpr: Number(e.target.value || 0) })}
                          style={{ width: '100%', padding: '0.3rem 0.4rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.75rem', boxSizing: 'border-box' }}
                        />
                      </td>
                      <td style={{ padding: '0.42rem 0.5rem' }}>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={row.physicalProgressPercent ?? 0}
                          onChange={(e) =>
                            updateRow(idx, {
                              physicalProgressPercent: Math.min(100, Math.max(0, Number(e.target.value || 0))),
                            })
                          }
                          style={{ width: '100%', padding: '0.3rem 0.4rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.75rem', boxSizing: 'border-box' }}
                        />
                      </td>
                      <td style={{ padding: '0.42rem 0.5rem' }}>
                        <input
                          type="text"
                          placeholder="संक्षिप्त कैफियत..."
                          value={row.remarks || ''}
                          onChange={(e) => updateRow(idx, { remarks: e.target.value })}
                          style={{ width: '100%', padding: '0.3rem 0.45rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.74rem', boxSizing: 'border-box' }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {programRows.length > 0 && (
          <div style={{ marginTop: '0.45rem', fontSize: '0.71rem', color: '#059669', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle2 size={13} />
            <span>
              प्रतिवेदन सुरक्षित गर्दा माथिका कार्यक्रमहरूको कार्यान्वयन अवस्था, खर्च र प्रगति % वार्षिक कार्ययोजनामा पनि स्वतः अद्यावधिक हुन्छ।
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

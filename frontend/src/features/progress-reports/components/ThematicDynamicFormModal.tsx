import React, { useState, useEffect } from 'react';
import { X, Camera, Sparkles, CheckCircle2, Award, ChevronDown, ChevronUp } from 'lucide-react';
import {
  THEMATIC_MODULE_SCHEMAS,
  TEN_YEAR_FISCAL_YEARS,
  PERIOD_TYPES,
  BEST_PRACTICE_CATEGORIES,
  getModuleSchema,
  getLgoaDomain,
  getTenantTenureConfig,
  getImpactFieldLabel,
  resolveCanonicalModuleKey,
  type ThematicModuleDef,
} from '../thematicModuleSchemas';
import type { ThematicRecordItem } from '../../../api/reports';
import { useTenant } from '../../../context/TenantContext';
import { useFiscalYear } from '../../../context/FiscalYearContext';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';

interface ThematicDynamicFormModalProps {
  initialModuleKey: number;
  initialPeriodType?: string;
  recordToEdit?: ThematicRecordItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (recordData: any) => void;
  isPending: boolean;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.5rem 0.65rem',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  fontSize: '0.85rem',
  color: '#0F172A',
  backgroundColor: '#FFFFFF',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  fontSize: '0.78rem',
  fontWeight: 700,
  color: '#1E293B',
  display: 'block',
  marginBottom: '0.28rem',
};

export const ThematicDynamicFormModal: React.FC<ThematicDynamicFormModalProps> = ({
  initialModuleKey,
  initialPeriodType,
  recordToEdit = null,
  isOpen,
  onClose,
  onSubmit,
  isPending,
}) => {
  const { settings, tenantId } = useTenant();
  const { activeFiscalYear, currentFiscalYear } = useFiscalYear();

  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह कार्यपालिकाको कार्यालय';
  const wardCount = Math.max(1, Number(settings?.ward_count || 9));
  const defaultFiscalYear = activeFiscalYear || currentFiscalYear?.name || '२०८१/०८२';
  const tenantPrefix = (tenantId || 'MUN').slice(0, 4).toUpperCase();
  const tenureConfig = getTenantTenureConfig(tenantId, settings);
  const resolvedDefaultPeriod = initialPeriodType || tenureConfig.defaultPeriodType;

  const [selectedModuleKey, setSelectedModuleKey] = useState<number>(() =>
    resolveCanonicalModuleKey(initialModuleKey || 5)
  );

  // Universal Fields State (zero tenant-specific hardcoded data)
  const [universalData, setUniversalData] = useState({
    assetUniqueId: '',
    planCode: '',
    fiscalYear: defaultFiscalYear,
    periodType: initialPeriodType || '1_year',
    wardNumber: 1,
    toleBasti: '',
    startDate: '',
    completionDate: '',
    contractorOrCommittee: '',
    constructionCost: '',
    expenditureAmount: '',
    physicalProgressPercent: '100',
    beneficiaryHouseholds: '',
    beneficiaryPopulation: '',
    condition: 'good',
    lastMaintenanceDate: '',
    responsibleAgency: palikaName,
    lat: '',
    lng: '',
    gpsAccuracy: '',
    elevationMeters: '',
    geomType: 'point',
    beforePhotoUrl: '',
    afterPhotoUrl: '',
    videoUrl: '',
    dronePhotoUrl: '',
    digitalSignature: '',
  });

  const [thematicValues, setThematicValues] = useState<Record<string, any>>({});
  const [assetName, setAssetName] = useState('');
  const [showOptionalMedia, setShowOptionalMedia] = useState(false);

  const currentModuleDef: ThematicModuleDef = getModuleSchema(selectedModuleKey);
  const currentDomain = getLgoaDomain(currentModuleDef.lgoaDomain);
  const isTenYearContext = tenureConfig.isTenYear || universalData.periodType === '10_year';
  const isBestPracticeActive =
    universalData.periodType === 'best_practice' ||
    String(thematicValues.isBestPractice || '').toLowerCase() === 'yes' ||
    currentModuleDef.key === 19;

  const buildDefaultsForModule = (modDef: ThematicModuleDef): Record<string, any> => {
    const defaults: Record<string, any> = {};
    modDef.fields.forEach((f) => {
      defaults[f.id] = f.defaultValue !== undefined ? f.defaultValue : f.type === 'boolean' ? true : '';
    });
    return defaults;
  };

  useEffect(() => {
    if (!isOpen) return;

    if (recordToEdit) {
      const modKey = resolveCanonicalModuleKey(recordToEdit.moduleKey);
      const modDef = getModuleSchema(modKey);
      setSelectedModuleKey(modKey);
      setAssetName(recordToEdit.assetName || '');
      setUniversalData({
        assetUniqueId: recordToEdit.assetUniqueId || '',
        planCode: recordToEdit.planCode || '',
        fiscalYear: recordToEdit.fiscalYear || defaultFiscalYear,
        periodType: recordToEdit.periodType || resolvedDefaultPeriod,
        wardNumber: Number(recordToEdit.wardNumber ?? 0),
        toleBasti: recordToEdit.toleBasti || '',
        startDate: recordToEdit.startDate || '',
        completionDate: recordToEdit.completionDate || '',
        contractorOrCommittee: recordToEdit.contractorOrCommittee || '',
        constructionCost: recordToEdit.constructionCost ? String(recordToEdit.constructionCost) : '',
        expenditureAmount: recordToEdit.expenditureAmount ? String(recordToEdit.expenditureAmount) : '',
        physicalProgressPercent: String(recordToEdit.physicalProgressPercent ?? 100),
        beneficiaryHouseholds: recordToEdit.beneficiaryHouseholds ? String(recordToEdit.beneficiaryHouseholds) : '',
        beneficiaryPopulation: recordToEdit.beneficiaryPopulation ? String(recordToEdit.beneficiaryPopulation) : '',
        condition: recordToEdit.condition || 'good',
        lastMaintenanceDate: recordToEdit.lastMaintenanceDate || '',
        responsibleAgency: recordToEdit.responsibleAgency || palikaName,
        lat: recordToEdit.lat !== undefined && recordToEdit.lat !== null ? String(recordToEdit.lat) : '',
        lng: recordToEdit.lng !== undefined && recordToEdit.lng !== null ? String(recordToEdit.lng) : '',
        gpsAccuracy: recordToEdit.gpsAccuracy ? String(recordToEdit.gpsAccuracy) : '',
        elevationMeters: recordToEdit.elevationMeters ? String(recordToEdit.elevationMeters) : '',
        geomType: recordToEdit.geomType || 'point',
        beforePhotoUrl: recordToEdit.beforePhotoUrl || '',
        afterPhotoUrl: recordToEdit.afterPhotoUrl || '',
        videoUrl: recordToEdit.videoUrl || '',
        dronePhotoUrl: recordToEdit.dronePhotoUrl || '',
        digitalSignature: recordToEdit.digitalSignature || '',
      });
      setThematicValues({
        ...buildDefaultsForModule(modDef),
        ...(recordToEdit.thematicData || {}),
      });
      setShowOptionalMedia(Boolean(recordToEdit.beforePhotoUrl || recordToEdit.afterPhotoUrl || recordToEdit.lat || recordToEdit.lng));
      return;
    }

    const modKey = resolveCanonicalModuleKey(initialModuleKey || 5);
    const modDef = getModuleSchema(modKey);
    const shortCode = Date.now().toString().slice(-4);
    setSelectedModuleKey(modKey);
    setAssetName('');
    setUniversalData({
      assetUniqueId: `${tenantPrefix}-M${modDef.key}-W1-${shortCode}`,
      planCode: `${tenantPrefix}-W1-LGOA-${modDef.key}`,
      fiscalYear: defaultFiscalYear,
      periodType: resolvedDefaultPeriod,
      wardNumber: 1,
      toleBasti: '',
      startDate: '',
      completionDate: '',
      contractorOrCommittee: '',
      constructionCost: '',
      expenditureAmount: '',
      physicalProgressPercent: '100',
      beneficiaryHouseholds: '',
      beneficiaryPopulation: '',
      condition: 'good',
      lastMaintenanceDate: '',
      responsibleAgency: palikaName,
      lat: '',
      lng: '',
      gpsAccuracy: '',
      elevationMeters: '',
      geomType: 'point',
      beforePhotoUrl: '',
      afterPhotoUrl: '',
      videoUrl: '',
      dronePhotoUrl: '',
      digitalSignature: '',
    });
    setThematicValues(buildDefaultsForModule(modDef));
    setShowOptionalMedia(false);
  }, [isOpen, recordToEdit, initialModuleKey, resolvedDefaultPeriod, defaultFiscalYear, palikaName, tenantPrefix]);

  const handleModuleSelectChange = (newKey: number) => {
    const canon = resolveCanonicalModuleKey(newKey);
    const modDef = getModuleSchema(canon);
    setSelectedModuleKey(canon);

    const defaults = buildDefaultsForModule(modDef);
    setThematicValues((prev) => ({
      ...defaults,
      baselineStatus: prev.baselineStatus || defaults.baselineStatus || '',
      midterm2079Status: prev.midterm2079Status || defaults.midterm2079Status || '',
      fiveYearTarget: prev.fiveYearTarget || defaults.fiveYearTarget || '',
      achievedMilestone: prev.achievedMilestone || defaults.achievedMilestone || '',
      isBestPractice: prev.isBestPractice || defaults.isBestPractice || 'no',
      narrativeHighlight: prev.narrativeHighlight || defaults.narrativeHighlight || '',
    }));

    if (!recordToEdit) {
      const shortCode = Date.now().toString().slice(-4);
      setUniversalData((prev) => ({
        ...prev,
        assetUniqueId: `${tenantPrefix}-M${modDef.key}-W${prev.wardNumber}-${shortCode}`,
        planCode: `${tenantPrefix}-W${prev.wardNumber}-LGOA-${modDef.key}`,
      }));
    }
  };

  if (!isOpen) return null;

  const handleFieldChange = (fieldId: string, value: any) => {
    setThematicValues((prev) => ({ ...prev, [fieldId]: value }));
  };

  const handleUniversalChange = (field: string, value: any) => {
    setUniversalData((prev) => ({ ...prev, [field]: value }));
    if (field === 'periodType' && value === 'best_practice') {
      setThematicValues((prev) => ({ ...prev, isBestPractice: 'yes' }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName.trim()) {
      return;
    }

    const numOrZero = (v: string | number) => (v === '' || v === null || v === undefined ? 0 : Number(v));
    const optionalNum = (v: string | number) =>
      v === '' || v === null || v === undefined ? undefined : Number(v);

    const payload = {
      ...universalData,
      assetName: assetName.trim(),
      moduleKey: currentModuleDef.key,
      moduleTitleNepali: currentModuleDef.title,
      thematicData: {
        ...thematicValues,
        lgoaDomain: currentModuleDef.lgoaDomain,
        lgoaSectionRef: currentModuleDef.lgoaSectionRef,
      },
      wardNumber: Number(universalData.wardNumber) || 0,
      constructionCost: numOrZero(universalData.constructionCost),
      expenditureAmount: numOrZero(universalData.expenditureAmount),
      physicalProgressPercent: numOrZero(universalData.physicalProgressPercent),
      beneficiaryHouseholds: numOrZero(universalData.beneficiaryHouseholds),
      beneficiaryPopulation: numOrZero(universalData.beneficiaryPopulation),
      lat: optionalNum(universalData.lat),
      lng: optionalNum(universalData.lng),
      gpsAccuracy: optionalNum(universalData.gpsAccuracy),
      elevationMeters: optionalNum(universalData.elevationMeters),
    };

    onSubmit(payload);
  };

  const fiscalOptions = Array.from(
    new Set([defaultFiscalYear, ...TEN_YEAR_FISCAL_YEARS])
  );

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1200,
        padding: '1rem',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '940px',
          maxHeight: '92vh',
          overflowY: 'auto',
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.2rem 1.6rem',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: `linear-gradient(135deg, ${currentDomain.color} 0%, #0F4C81 100%)`,
            color: '#FFFFFF',
            borderTopLeftRadius: '16px',
            borderTopRightRadius: '16px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
              <span
                style={{
                  fontSize: '0.72rem',
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  padding: '0.15rem 0.6rem',
                  borderRadius: '999px',
                  fontWeight: 700,
                }}
              >
                {currentDomain.titleNp} • {currentModuleDef.lgoaSectionRef}
              </span>
              <span style={{ fontSize: '0.72rem', opacity: 0.92 }}>
                {palikaName} • {tenureConfig.shortTermLabel}
              </span>
            </div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: '#FFFFFF' }}>
              {recordToEdit ? `सम्पादन: ${currentModuleDef.title}` : currentModuleDef.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{ background: 'rgba(255,255,255,0.18)', border: 'none', borderRadius: '8px', padding: '0.35rem', cursor: 'pointer', color: '#FFFFFF' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Module & Report Period Selector */}
          <div
            style={{
              backgroundColor: '#F8FAFC',
              padding: '0.9rem 1rem',
              borderRadius: '12px',
              border: '1px solid #E2E8F0',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '0.85rem',
            }}
          >
            <div>
              <label style={{ ...labelStyle, color: '#0F4C81' }}>
                विषयगत क्षेत्र (LGOA २०७४ क्षेत्र)
              </label>
              <select
                value={currentModuleDef.key}
                onChange={(e) => handleModuleSelectChange(Number(e.target.value))}
                style={{ ...inputStyle, fontWeight: 600 }}
              >
                {THEMATIC_MODULE_SCHEMAS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.title} ({getLgoaDomain(m.lgoaDomain).titleNp})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ ...labelStyle, color: '#0F4C81' }}>
                प्रतिवेदन / प्रविष्टि प्रकार (Period / Highlight)
              </label>
              <select
                value={universalData.periodType}
                onChange={(e) => handleUniversalChange('periodType', e.target.value)}
                style={{ ...inputStyle, fontWeight: 600 }}
              >
                {PERIOD_TYPES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* खण्ड १: साझा विवरण */}
          <div style={{ border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.15rem', backgroundColor: '#FFFFFF' }}>
            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0F4C81', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.45rem', marginBottom: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={17} color="#0F4C81" />
              <span>खण्ड १: आयोजना, उपलब्धि तथा बजेट विवरण (Core LGOA Record)</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={labelStyle}>आयोजना / उपलब्धि / असल अभ्यासको शीर्षक*</label>
                <input
                  type="text"
                  required
                  placeholder="उदा: एक घर एक धारा खानेपानी अभियान / न्यायिक मेलमिलाप सुधार कार्यक्रम"
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>आर्थिक वर्ष*</label>
                <select
                  value={universalData.fiscalYear}
                  onChange={(e) => handleUniversalChange('fiscalYear', e.target.value)}
                  style={inputStyle}
                >
                  {fiscalOptions.map((fy) => (
                    <option key={fy} value={fy}>
                      आ.व. {fy} {fy === defaultFiscalYear ? '(चालु)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>वडा नं.*</label>
                <select
                  value={universalData.wardNumber}
                  onChange={(e) => handleUniversalChange('wardNumber', Number(e.target.value))}
                  style={inputStyle}
                >
                  <option value={0}>पालिकास्तर / समग्र पालिका</option>
                  {Array.from({ length: wardCount }, (_, idx) => idx + 1).map((w) => (
                    <option key={w} value={w}>
                      वडा नं. {toNepaliDigits(w)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>टोल / बस्ती / कार्यस्थल</label>
                <input
                  type="text"
                  placeholder="टोल वा स्थानको नाम"
                  value={universalData.toleBasti}
                  onChange={(e) => handleUniversalChange('toleBasti', e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>जिम्मेवार शाखा / उपभोक्ता समिति</label>
                <input
                  type="text"
                  placeholder={palikaName}
                  value={universalData.responsibleAgency}
                  onChange={(e) => handleUniversalChange('responsibleAgency', e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>विनियोजित / अनुमानित लागत (रु.)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={universalData.constructionCost}
                  onChange={(e) => handleUniversalChange('constructionCost', e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>यथार्थ खर्च रकम (रु.)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={universalData.expenditureAmount}
                  onChange={(e) => handleUniversalChange('expenditureAmount', e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>भौतिक प्रगति (%)*</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={universalData.physicalProgressPercent}
                  onChange={(e) => handleUniversalChange('physicalProgressPercent', e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>हालको अवस्था (Status / Condition)*</label>
                <select
                  value={universalData.condition}
                  onChange={(e) => handleUniversalChange('condition', e.target.value)}
                  style={inputStyle}
                >
                  <option value="excellent">उत्कृष्ट / पूर्ण सफल (Excellent)</option>
                  <option value="good">राम्रो / चालु (Good)</option>
                  <option value="fair">सामान्य / प्रगतिमा (Fair)</option>
                  <option value="needs_repair">सुधार / मर्मत आवश्यक (Needs Attention)</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>लाभान्वित घरधुरी संख्या</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={universalData.beneficiaryHouseholds}
                  onChange={(e) => handleUniversalChange('beneficiaryHouseholds', e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>लाभान्वित जनसंख्या (व्यक्ति)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={universalData.beneficiaryPopulation}
                  onChange={(e) => handleUniversalChange('beneficiaryPopulation', e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* खण्ड २: विषयगत सूचक तथा ५ वर्षे प्रभाव */}
          <div style={{ border: `1px solid ${currentDomain.borderColor}`, borderRadius: '12px', padding: '1.15rem', backgroundColor: currentDomain.bgSoft }}>
            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: currentDomain.color, borderBottom: `1px solid ${currentDomain.borderColor}`, paddingBottom: '0.45rem', marginBottom: '0.9rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle2 size={17} color={currentDomain.color} />
                <span>
                  खण्ड २: {currentModuleDef.title} — विशिष्ट सूचक र{' '}
                  {isTenYearContext ? '१० वर्षे (२०७४–२०८४) प्रभाव' : '५ वर्षे प्रभाव'}
                </span>
              </div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700 }}>
                {
                  currentModuleDef.fields.filter(
                    (f) => f.id !== 'midterm2079Status' || isTenYearContext || Boolean(thematicValues.midterm2079Status),
                  ).length
                }{' '}
                वटा सूचकहरू
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem' }}>
              {currentModuleDef.fields
                .filter(
                  (f) =>
                    (f.id !== 'midterm2079Status' || isTenYearContext || Boolean(thematicValues.midterm2079Status)) &&
                    !(isBestPracticeActive && (f.id === 'costOrTimeSavingNote' || f.id === 'replicabilityNote')),
                )
                .map((f) => {
                  const displayLabel = getImpactFieldLabel(f, isTenYearContext);
                  return (
                <div
                  key={f.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.25rem',
                    gridColumn: f.type === 'textarea' ? '1 / -1' : undefined,
                  }}
                >
                  <label style={labelStyle}>
                    {displayLabel} {f.unit ? `(${f.unit})` : ''} {f.required ? '*' : ''}
                  </label>

                  {f.type === 'text' && (
                    <input
                      type="text"
                      required={f.required}
                      placeholder={f.placeholder || f.label}
                      value={thematicValues[f.id] || ''}
                      onChange={(e) => handleFieldChange(f.id, e.target.value)}
                      style={inputStyle}
                    />
                  )}

                  {f.type === 'number' && (
                    <div style={{ position: 'relative' }}>
                      <input
                        type="number"
                        step="any"
                        required={f.required}
                        placeholder={f.placeholder || '0'}
                        value={thematicValues[f.id] !== undefined ? thematicValues[f.id] : ''}
                        onChange={(e) => handleFieldChange(f.id, e.target.value === '' ? '' : Number(e.target.value))}
                        style={inputStyle}
                      />
                      {f.unit && (
                        <span style={{ position: 'absolute', right: '10px', top: '8px', fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>
                          {f.unit}
                        </span>
                      )}
                    </div>
                  )}

                  {f.type === 'select' && (
                    <select
                      value={thematicValues[f.id] || f.options?.[0]?.value}
                      onChange={(e) => handleFieldChange(f.id, e.target.value)}
                      style={inputStyle}
                    >
                      {f.options?.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {f.type === 'boolean' && (
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.15rem' }}>
                      <button
                        type="button"
                        onClick={() => handleFieldChange(f.id, true)}
                        style={{
                          padding: '0.35rem 0.85rem',
                          borderRadius: '6px',
                          border: `1px solid ${thematicValues[f.id] === true ? '#10B981' : '#CBD5E1'}`,
                          backgroundColor: thematicValues[f.id] === true ? '#ECFDF5' : '#FFFFFF',
                          color: thematicValues[f.id] === true ? '#065F46' : '#475569',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                        }}
                      >
                        ✓ छ / हो
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFieldChange(f.id, false)}
                        style={{
                          padding: '0.35rem 0.85rem',
                          borderRadius: '6px',
                          border: `1px solid ${thematicValues[f.id] === false ? '#EF4444' : '#CBD5E1'}`,
                          backgroundColor: thematicValues[f.id] === false ? '#FEF2F2' : '#FFFFFF',
                          color: thematicValues[f.id] === false ? '#991B1B' : '#475569',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                        }}
                      >
                        ✗ छैन / होइन
                      </button>
                    </div>
                  )}

                  {f.type === 'textarea' && (
                    <textarea
                      rows={2}
                      placeholder={f.placeholder || displayLabel}
                      value={thematicValues[f.id] || ''}
                      onChange={(e) => handleFieldChange(f.id, e.target.value)}
                      style={inputStyle}
                    />
                  )}
                </div>
                  );
                })}
            </div>
          </div>

          {/* खण्ड २(ख): स्थानीय तहको असल अभ्यास (Best Practice — LISA मापदण्ड) स्पष्ट विवरण */}
          {isBestPracticeActive && (
            <div
              style={{
                border: '1.5px solid #34D399',
                borderRadius: '12px',
                padding: '1.15rem',
                background: 'linear-gradient(180deg, #ECFDF5 0%, #F0FDF4 100%)',
              }}
            >
              <div
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  color: '#065F46',
                  borderBottom: '1px solid #A7F3D0',
                  paddingBottom: '0.45rem',
                  marginBottom: '0.9rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Award size={18} color="#059669" />
                  <span>खण्ड २(ख): स्थानीय तहको असल अभ्यास (Best Practice — LISA तथा प्रकाशन मापदण्ड)</span>
                </div>
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    backgroundColor: '#059669',
                    color: '#FFFFFF',
                    padding: '0.15rem 0.55rem',
                    borderRadius: '999px',
                  }}
                >
                  पुस्तक र प्रदर्शनीमा विशेष केस-स्टडी बन्नेछ
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={labelStyle}>असल अभ्यासको मुख्य विधा (Best Practice Category)</label>
                  <select
                    value={thematicValues.bestPracticeCategory || BEST_PRACTICE_CATEGORIES[0].value}
                    onChange={(e) => handleFieldChange('bestPracticeCategory', e.target.value)}
                    style={{ ...inputStyle, fontWeight: 600 }}
                  >
                    {BEST_PRACTICE_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>कार्यपालिका / सभा निर्णय वा कार्यविधि सन्दर्भ</label>
                  <input
                    type="text"
                    placeholder="उदा: गाउँसभा निर्णय २०८०/०३/१० वा कार्यविधि २०७९"
                    value={thematicValues.decisionOrPolicyRef || ''}
                    onChange={(e) => handleFieldChange('decisionOrPolicyRef', e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>अवलम्बन गरिएको नवीनतम अभ्यास / कार्यप्रक्रिया (Innovation &amp; Process)</label>
                  <textarea
                    rows={2}
                    placeholder="परम्परागत कार्यशैलीभन्दा के फरक र नवीन विधि अपनाइयो? स्पष्ट बुँदामा लेख्नुहोस्..."
                    value={thematicValues.innovationMethod || ''}
                    onChange={(e) => handleFieldChange('innovationMethod', e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>समय, लागत बचत वा सेवामा आएको सुधार</label>
                  <input
                    type="text"
                    placeholder="उदा: सेवा समय ३ दिनबाट ३० मिनेटमा घट्यो / ४०% लागत बचत"
                    value={thematicValues.costOrTimeSavingNote || ''}
                    onChange={(e) => handleFieldChange('costOrTimeSavingNote', e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>दिगोपना र अन्य स्थानीय तहले अनुकरण गर्न सक्ने पक्ष</label>
                  <input
                    type="text"
                    placeholder="उदा: कम स्रोतमा सबै ७५३ पालिकाले लागू गर्न सक्ने मोडेल"
                    value={thematicValues.replicabilityNote || ''}
                    onChange={(e) => handleFieldChange('replicabilityNote', e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>
            </div>
          )}

          {/* खण्ड ३: फोटो तथा थप प्राविधिक विवरण (ऐच्छिक — Collapsible to keep form clean) */}
          <div style={{ border: '1px solid #E2E8F0', borderRadius: '12px', padding: '0.85rem 1.1rem', backgroundColor: '#F8FAFC' }}>
            <button
              type="button"
              onClick={() => setShowOptionalMedia((v) => !v)}
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                fontSize: '0.88rem',
                fontWeight: 800,
                color: '#0F4C81',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                <Camera size={16} color="#0F4C81" />
                <span>फोटो (Before / After) तथा थप विवरण थप्नुहोस् (ऐच्छिक)</span>
              </span>
              {showOptionalMedia ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>

            {showOptionalMedia && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.85rem', marginTop: '0.9rem', paddingTop: '0.85rem', borderTop: '1px solid #E2E8F0' }}>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={labelStyle}>पहिलेको फोटो लिङ्क (Before Photo URL)</label>
                  <input
                    type="url"
                    placeholder="https://... (छैन भने खाली छोड्नुहोस्)"
                    value={universalData.beforePhotoUrl}
                    onChange={(e) => handleUniversalChange('beforePhotoUrl', e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div style={{ gridColumn: 'span 2' }}>
                  <label style={labelStyle}>सम्पन्न पछिको फोटो लिङ्क (After Photo URL)</label>
                  <input
                    type="url"
                    placeholder="https://... (छैन भने खाली छोड्नुहोस्)"
                    value={universalData.afterPhotoUrl}
                    onChange={(e) => handleUniversalChange('afterPhotoUrl', e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>GPS Latitude (अक्षांश)</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="उदा: 27.9745"
                    value={universalData.lat}
                    onChange={(e) => handleUniversalChange('lat', e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>GPS Longitude (देशान्तर)</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="उदा: 85.7489"
                    value={universalData.lng}
                    onChange={(e) => handleUniversalChange('lng', e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>प्रमाणितकर्ता / शाखा प्रमुख</label>
                  <input
                    type="text"
                    placeholder="शाखा प्रमुख वा जनप्रतिनिधि नाम"
                    value={universalData.digitalSignature}
                    onChange={(e) => handleUniversalChange('digitalSignature', e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.25rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.6rem 1.4rem',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#334155',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              रद्द गर्नुहोस्
            </button>

            <button
              type="submit"
              disabled={isPending}
              style={{
                padding: '0.6rem 1.7rem',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#0F4C81',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.88rem',
                cursor: isPending ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 12px rgba(15, 76, 129, 0.28)',
              }}
            >
              {isPending
                ? 'सेभ हुँदैछ...'
                : recordToEdit
                  ? 'संशोधन सुरक्षित गर्नुहोस् (Update)'
                  : 'डेटाबेसमा सुरक्षित गर्नुहोस्'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

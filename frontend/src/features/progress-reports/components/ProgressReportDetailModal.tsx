import React, { useState } from 'react';
import { Award, CheckCircle2, Edit2, Printer, X } from 'lucide-react';
import type { ThematicRecordItem } from '../../../api/reports';
import {
  getBestPracticeCategoryMeta,
  getImpactFieldLabel,
  getModuleSchema,
  getTenantTenureConfig,
} from '../thematicModuleSchemas';
import { formatNprShort, npNum, npText } from '../progressReportsShared';
import { useTenant } from '../../../context/TenantContext';
import { printElement } from '../../../components/common/CentralLetterhead';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';

export interface ProgressReportDetailModalProps {
  selectedRecordForDetail: ThematicRecordItem;
  onClose: () => void;
  isAdmin?: boolean;
  onEdit?: (record: ThematicRecordItem) => void;
}

export const ProgressReportDetailModal: React.FC<ProgressReportDetailModalProps> = ({
  selectedRecordForDetail,
  onClose,
  isAdmin = false,
  onEdit,
}) => {
  const { settings, tenantId } = useTenant();
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);
  const setSelectedRecordForDetail = (_val: ThematicRecordItem | null) => onClose();
  const tenureConfig = getTenantTenureConfig(tenantId, settings);
  const isTenYearContext =
    tenureConfig.isTenYear || selectedRecordForDetail.periodType === '10_year';
  const td = selectedRecordForDetail.thematicData || {};
  const isBp =
    selectedRecordForDetail.periodType === 'best_practice' ||
    String(td.isBestPractice || '').toLowerCase() === 'yes';
  const bpCat = getBestPracticeCategoryMeta(td.bestPracticeCategory);
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  return (
    <>
      {selectedRecordForDetail && (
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
            id="printable-single-progress-case-study"
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '780px',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '1.45rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.75rem', gap: '0.75rem' }}>
              <div>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0F4C81', backgroundColor: '#EFF6FF', padding: '0.15rem 0.55rem', borderRadius: '999px' }}>
                    {selectedRecordForDetail.moduleTitleNepali}
                  </span>
                  {isBp && (
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: bpCat.color, backgroundColor: bpCat.bg, border: `1px solid ${bpCat.color}33`, padding: '0.15rem 0.6rem', borderRadius: '999px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Award size={12} /> {bpCat.label}
                    </span>
                  )}
                </div>
                <h3 style={{ fontSize: '1.18rem', fontWeight: 800, margin: '0.35rem 0 0', color: '#0F172A' }}>
                  {selectedRecordForDetail.assetName}
                </h3>
                <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '0.15rem' }}>
                  {palikaName} • {selectedRecordForDetail.wardNumber > 0 ? `वडा नं. ${toNepaliDigits(selectedRecordForDetail.wardNumber)}` : 'पालिकास्तर'}
                  {selectedRecordForDetail.toleBasti ? ` (${selectedRecordForDetail.toleBasti})` : ''} • आ.व. {selectedRecordForDetail.fiscalYear}
                </div>
              </div>
              <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => printElement('printable-single-progress-case-study', 'A4')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    padding: '0.35rem 0.7rem',
                    borderRadius: '7px',
                    border: '1px solid #A7F3D0',
                    backgroundColor: '#ECFDF5',
                    color: '#065F46',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Printer size={13} />
                  <span>प्रिन्ट</span>
                </button>
                {isAdmin && onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      onEdit(selectedRecordForDetail);
                      onClose();
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      padding: '0.35rem 0.7rem',
                      borderRadius: '7px',
                      border: '1px solid #BFDBFE',
                      backgroundColor: '#EFF6FF',
                      color: '#0F4C81',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Edit2 size={13} />
                    <span>सम्पादन</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedRecordForDetail(null)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.7rem', backgroundColor: '#F8FAFC', padding: '0.85rem', borderRadius: '10px' }}>
              <div><div style={{ fontSize: '0.7rem', color: '#64748B' }}>विनियोजित लागत</div><strong>{formatNprShort(selectedRecordForDetail.constructionCost)}</strong></div>
              <div><div style={{ fontSize: '0.7rem', color: '#64748B' }}>यथार्थ खर्च</div><strong style={{ color: '#059669' }}>{formatNprShort(selectedRecordForDetail.expenditureAmount)}</strong></div>
              <div><div style={{ fontSize: '0.7rem', color: '#64748B' }}>भौतिक प्रगति</div><strong>{npText(selectedRecordForDetail.physicalProgressPercent)}%</strong></div>
              <div><div style={{ fontSize: '0.7rem', color: '#64748B' }}>लाभान्वित जनसंख्या</div><strong>{npNum(selectedRecordForDetail.beneficiaryPopulation || 0)} जना</strong></div>
            </div>

            {/* Structured Best Practice / Transformation Case Study Box */}
            {(isBp || td.baselineStatus || td.achievedMilestone || td.narrativeHighlight || td.innovationMethod) && (
              <div
                style={{
                  border: isBp ? '1.5px solid #6EE7B7' : '1px solid #CBD5E1',
                  backgroundColor: isBp ? '#F0FDF4' : '#F8FAFC',
                  borderRadius: '11px',
                  padding: '0.95rem 1.05rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 800, color: isBp ? '#065F46' : '#0F4C81', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <CheckCircle2 size={16} />
                    <span>
                      {isBp
                        ? 'स्थानीय तह असल अभ्यास केस-स्टडी (समस्या → नवीन अभ्यास → उपलब्धि → अनुकरणीय पक्ष)'
                        : 'कार्यकालगत रूपान्तरण तथा प्रभाव सारांश'}
                    </span>
                  </div>
                  {td.decisionOrPolicyRef && (
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#475569', backgroundColor: '#FFFFFF', padding: '0.15rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1' }}>
                      सन्दर्भ: {td.decisionOrPolicyRef}
                    </span>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.55rem', fontSize: '0.78rem' }}>
                  {td.baselineStatus && (
                    <div style={{ backgroundColor: '#FFFFFF', padding: '0.55rem 0.7rem', borderRadius: '8px', borderLeft: '3px solid #EF4444' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#B91C1C' }}>१. पहिलेको अवस्था / चुनौती</div>
                      <div style={{ color: '#1E293B', marginTop: '2px' }}>{td.baselineStatus}</div>
                    </div>
                  )}
                  {td.midterm2079Status && (
                    <div style={{ backgroundColor: '#FFFFFF', padding: '0.55rem 0.7rem', borderRadius: '8px', borderLeft: '3px solid #D97706' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#B45309' }}>प्रथम कार्यकाल (२०७९) अवस्था</div>
                      <div style={{ color: '#1E293B', marginTop: '2px' }}>{td.midterm2079Status}</div>
                    </div>
                  )}
                  {td.innovationMethod && (
                    <div style={{ backgroundColor: '#FFFFFF', padding: '0.55rem 0.7rem', borderRadius: '8px', borderLeft: '3px solid #0284C7' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#0369A1' }}>२. अवलम्बन गरिएको नवीनतम अभ्यास</div>
                      <div style={{ color: '#1E293B', marginTop: '2px' }}>{td.innovationMethod}</div>
                    </div>
                  )}
                  {td.achievedMilestone && (
                    <div style={{ backgroundColor: '#FFFFFF', padding: '0.55rem 0.7rem', borderRadius: '8px', borderLeft: '3px solid #059669' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#047857' }}>३. प्राप्त ठोस उपलब्धि</div>
                      <div style={{ color: '#064E3B', fontWeight: 700, marginTop: '2px' }}>{td.achievedMilestone}</div>
                    </div>
                  )}
                  {td.costOrTimeSavingNote && (
                    <div style={{ backgroundColor: '#FFFFFF', padding: '0.55rem 0.7rem', borderRadius: '8px', borderLeft: '3px solid #7C3AED' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#6D28D9' }}>४. समय / लागत बचत र प्रभाव</div>
                      <div style={{ color: '#1E293B', marginTop: '2px' }}>{td.costOrTimeSavingNote}</div>
                    </div>
                  )}
                  {td.replicabilityNote && (
                    <div style={{ backgroundColor: '#FFFFFF', padding: '0.55rem 0.7rem', borderRadius: '8px', borderLeft: '3px solid #0D9488' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#0F766E' }}>५. दिगोपना र अनुकरणीय पक्ष</div>
                      <div style={{ color: '#1E293B', marginTop: '2px' }}>{td.replicabilityNote}</div>
                    </div>
                  )}
                </div>

                {td.narrativeHighlight && (
                  <div style={{ backgroundColor: '#FFFFFF', padding: '0.65rem 0.8rem', borderRadius: '8px', border: '1px solid #D1FAE5', fontSize: '0.8rem', color: '#1E293B', lineHeight: 1.55 }}>
                    <strong style={{ color: '#065F46' }}>सफलताको कथा / विस्तृत विवरण: </strong>
                    {td.narrativeHighlight}
                  </div>
                )}
              </div>
            )}

            {selectedRecordForDetail.thematicData && Object.keys(selectedRecordForDetail.thematicData).length > 0 && (() => {
              const META_KEYS = new Set([
                'lgoaDomain',
                'lgoaSectionRef',
                'baselineStatus',
                'midterm2079Status',
                'achievedMilestone',
                'narrativeHighlight',
                'innovationMethod',
                'costOrTimeSavingNote',
                'replicabilityNote',
                'bestPracticeCategory',
                'decisionOrPolicyRef',
                'isBestPractice',
              ]);
              const modSchema = getModuleSchema(selectedRecordForDetail.moduleKey);
              const allFieldDefs = [...modSchema.fields, ...(modSchema.legacyFieldDefs || [])];
              const tdObj = selectedRecordForDetail.thematicData || {};

              const formatEntry = (k: string, v: any) => {
                const fieldDef = allFieldDefs.find((f) => f.id === k);
                const fieldLabel = fieldDef
                  ? getImpactFieldLabel(fieldDef, isTenYearContext).replace(' (पुरानो)', '')
                  : k;
                let displayVal = String(v);
                if (fieldDef?.type === 'select') {
                  displayVal = fieldDef.options?.find((o) => o.value === v)?.label || displayVal;
                } else if (fieldDef?.type === 'boolean') {
                  displayVal = v ? 'छ / हो' : 'छैन';
                }
                return (
                  <div key={k} style={{ backgroundColor: '#F8FAFC', padding: '0.45rem 0.6rem', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{fieldLabel}</div>
                    <div style={{ fontWeight: 700, color: '#0F172A' }}>
                      {displayVal}
                      {fieldDef?.unit ? ` ${fieldDef.unit}` : ''}
                    </div>
                  </div>
                );
              };

              const nonEmptyEntries = Object.entries(tdObj).filter(
                ([k, v]) => v !== '' && v !== null && v !== undefined && !META_KEYS.has(k)
              );

              if (nonEmptyEntries.length === 0) return null;

              if (modSchema.indicatorGroups && modSchema.indicatorGroups.length > 0) {
                const groupedSections = modSchema.indicatorGroups
                  .slice()
                  .sort((a, b) => a.order - b.order)
                  .map((g) => ({
                    group: g,
                    entries: nonEmptyEntries.filter(([k]) => modSchema.fields.find((f) => f.id === k)?.groupId === g.id),
                  }))
                  .filter((s) => s.entries.length > 0);
                const groupedKeySet = new Set(groupedSections.flatMap((s) => s.entries.map(([k]) => k)));
                const otherEntries = nonEmptyEntries.filter(([k]) => !groupedKeySet.has(k));

                return (
                  <div style={{ border: '1px solid #E2E8F0', borderRadius: '10px', padding: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#264F8B' }}>विषयगत सूचक विवरण</div>
                    {groupedSections.map(({ group, entries }) => (
                      <div key={group.id} style={{ border: '1px solid #E2E8F0', borderRadius: '8px', overflow: 'hidden' }}>
                        <div style={{ backgroundColor: '#F4F8FF', borderBottom: '1px solid #E2E8F0', padding: '0.4rem 0.65rem', fontSize: '0.76rem', fontWeight: 700, color: '#264F8B' }}>
                          {group.title}
                        </div>
                        <div style={{ padding: '0.55rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.5rem', fontSize: '0.78rem' }}>
                          {entries.map(([k, v]) => formatEntry(k, v))}
                        </div>
                      </div>
                    ))}
                    {otherEntries.length > 0 && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.5rem', fontSize: '0.78rem' }}>
                        {otherEntries.map(([k, v]) => formatEntry(k, v))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div style={{ border: '1px solid #E2E8F0', borderRadius: '10px', padding: '0.85rem' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F4C81', marginBottom: '0.5rem' }}>विषयगत सूचक विवरण</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.55rem', fontSize: '0.78rem' }}>
                    {nonEmptyEntries.map(([k, v]) => formatEntry(k, v))}
                  </div>
                </div>
              );
            })()}

            {(selectedRecordForDetail.beforePhotoUrl || selectedRecordForDetail.afterPhotoUrl) && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                {selectedRecordForDetail.beforePhotoUrl && (
                  <div onClick={() => setPreviewImage({ url: selectedRecordForDetail.beforePhotoUrl!, title: 'पहिलेको अवस्था (Before)' })} style={{ cursor: 'pointer' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>पहिलेको फोटो (Before)</div>
                    <img src={selectedRecordForDetail.beforePhotoUrl} alt="Before" style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '8px' }} />
                  </div>
                )}
                {selectedRecordForDetail.afterPhotoUrl && (
                  <div onClick={() => setPreviewImage({ url: selectedRecordForDetail.afterPhotoUrl!, title: 'सम्पन्न पछि (After)' })} style={{ cursor: 'pointer' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#059669', marginBottom: '0.25rem' }}>पछिको फोटो (After)</div>
                    <img src={selectedRecordForDetail.afterPhotoUrl} alt="After" style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '8px' }} />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full Photo Lightbox */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.85)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1400,
            padding: '1.5rem',
          }}
        >
          <img src={previewImage.url} alt={previewImage.title} style={{ maxWidth: '90%', maxHeight: '80vh', borderRadius: '10px' }} />
          <div style={{ color: '#FFFFFF', marginTop: '0.75rem', fontWeight: 700 }}>{previewImage.title}</div>
        </div>
      )}
    </>
  );
};

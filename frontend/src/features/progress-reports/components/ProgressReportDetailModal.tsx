import React, { useState } from 'react';
import { Edit2, X } from 'lucide-react';
import type { ThematicRecordItem } from '../../../api/reports';
import {
  getImpactFieldLabel,
  getModuleSchema,
  getTenantTenureConfig,
} from '../thematicModuleSchemas';
import { formatNprShort } from '../progressReportsShared';
import { useTenant } from '../../../context/TenantContext';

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
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '720px',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: '1.4rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.75rem' }}>
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0F4C81', backgroundColor: '#EFF6FF', padding: '0.15rem 0.55rem', borderRadius: '999px' }}>
                  {selectedRecordForDetail.moduleTitleNepali}
                </span>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0.35rem 0 0', color: '#0F172A' }}>
                  {selectedRecordForDetail.assetName}
                </h3>
                <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '0.15rem' }}>
                  {selectedRecordForDetail.wardNumber > 0 ? `वडा नं. ${selectedRecordForDetail.wardNumber}` : 'पालिकास्तर'} • आ.व. {selectedRecordForDetail.fiscalYear}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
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
              <div><div style={{ fontSize: '0.7rem', color: '#64748B' }}>भौतिक प्रगति</div><strong>{selectedRecordForDetail.physicalProgressPercent}%</strong></div>
              <div><div style={{ fontSize: '0.7rem', color: '#64748B' }}>लाभान्वित जनसंख्या</div><strong>{(selectedRecordForDetail.beneficiaryPopulation || 0).toLocaleString()} जना</strong></div>
            </div>

            {selectedRecordForDetail.thematicData && Object.keys(selectedRecordForDetail.thematicData).length > 0 && (
              <div style={{ border: '1px solid #E2E8F0', borderRadius: '10px', padding: '0.85rem' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F4C81', marginBottom: '0.5rem' }}>विषयगत सूचक विवरण</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.55rem', fontSize: '0.78rem' }}>
                  {Object.entries(selectedRecordForDetail.thematicData)
                    .filter(([k, v]) => v !== '' && v !== null && v !== undefined && !['lgoaDomain', 'lgoaSectionRef'].includes(k))
                    .map(([k, v]) => {
                      const fieldDef = getModuleSchema(selectedRecordForDetail.moduleKey).fields.find((f) => f.id === k);
                      const fieldLabel = fieldDef ? getImpactFieldLabel(fieldDef, isTenYearContext) : k;
                      return (
                        <div key={k} style={{ backgroundColor: '#F8FAFC', padding: '0.45rem 0.6rem', borderRadius: '6px' }}>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{fieldLabel}</div>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{String(v)}</div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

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

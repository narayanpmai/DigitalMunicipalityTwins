import React from 'react';
import { Edit3 } from 'lucide-react';
import { Modal } from '../../../components/common';

export interface BookEditorialModalProps {
  isOpen: boolean;
  palikaName: string;
  editorialDraft: Record<string, string>;
  editorialStatus: string | null;
  isSaving: boolean;
  onChangeDraft: (next: Record<string, string>) => void;
  onClose: () => void;
  onSave: () => void;
}

const EDITORIAL_FIELDS = [
  { key: 'chairForeword', label: 'गाउँपालिका अध्यक्षको मन्तव्य', rows: 3 },
  { key: 'viceChairForeword', label: 'गाउँपालिका उपाध्यक्षको मन्तव्य', rows: 3 },
  { key: 'caoForeword', label: 'प्रमुख प्रशासकीय अधिकृतको भनाइ', rows: 3 },
  { key: 'introNarrative', label: 'पालिका : परिचय (भाषागत पाठ — खाली छोडे स्वतः भरिने)', rows: 3 },
  { key: 'geoNarrative', label: 'भौगोलिक अवस्था र प्राकृतिक सम्पदा (भाषागत पाठ — खाली छोडे स्वतः भरिने)', rows: 3 },
  { key: 'demoNarrative', label: 'जनसाङ्ख्यिक संरचना (भाषागत विश्लेषण — खाली छोडे स्वतः भरिने)', rows: 3 },
  { key: 'closingNote', label: 'अन्तिम पृष्ठ आभार / समापन नोट (ऐच्छिक)', rows: 2 },
];

export const BookEditorialModal: React.FC<BookEditorialModalProps> = ({
  isOpen,
  palikaName,
  editorialDraft,
  editorialStatus,
  isSaving,
  onChangeDraft,
  onClose,
  onSave,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      className="no-print"
      icon={<Edit3 size={18} />}
      title={`पुस्तक सम्पादन — मन्तव्य तथा भाषागत पाठ (${palikaName})`}
      subtitle="खाली छोडिएका खण्डहरूमा डेटाबेसबाट स्वतः नेपाली भाषागत पाठ तयार हुनेछ।"
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', width: '100%' }}>
          <div style={{ flex: 1, minWidth: '180px' }}>
            {editorialStatus && (
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: editorialStatus.includes('सफलतापूर्वक') ? '#065F46' : '#B91C1C' }}>
                {editorialStatus.includes('सफलतापूर्वक') ? '✓ ' : '⚠️ '}{editorialStatus}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.48rem 1rem',
                borderRadius: 'var(--dt-radius-md, 8px)',
                border: '1px solid var(--dt-border-strong, #CBD5E1)',
                background: 'var(--dt-surface, #FFFFFF)',
                color: 'var(--dt-text-muted, #475569)',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              रद्द
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={onSave}
              style={{
                padding: '0.48rem 1.2rem',
                borderRadius: 'var(--dt-radius-md, 8px)',
                border: 'none',
                background: '#0B3B66',
                color: '#FFFFFF',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {isSaving ? 'सुरक्षित हुँदैछ...' : 'परिवर्तन सुरक्षित गर्नुहोस्'}
            </button>
          </div>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>
            प्रकाशन संस्करण
          </label>
          <input
            type="text"
            value={editorialDraft.publicationEdition || ''}
            onChange={(e) => onChangeDraft({ ...editorialDraft, publicationEdition: e.target.value })}
            style={{ width: '100%', padding: '0.48rem 0.7rem', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.85rem', boxSizing: 'border-box' }}
          />
        </div>

        {EDITORIAL_FIELDS.map((fld) => (
          <div key={fld.key}>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>
              {fld.label}
            </label>
            <textarea
              rows={fld.rows}
              value={editorialDraft[fld.key] || ''}
              onChange={(e) => onChangeDraft({ ...editorialDraft, [fld.key]: e.target.value })}
              style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.84rem', boxSizing: 'border-box', fontFamily: 'inherit', lineHeight: 1.55 }}
            />
          </div>
        ))}
      </div>
    </Modal>
  );
};

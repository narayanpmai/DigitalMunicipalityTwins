import type React from 'react';

export const APPROVAL_PIPELINE_STAGES: Array<{
  key: string;
  labelNp: string;
  roleLabel: string;
  allowedRoles: string[];
}> = [
  {
    key: 'draft',
    labelNp: '१. योजना दर्ता (Draft)',
    roleLabel: 'योजना शाखा / वडा',
    allowedRoles: ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer', 'engineer', 'accountant', 'ward_user', 'data_entry'],
  },
  {
    key: 'technical_verified',
    labelNp: '२. प्राविधिक प्रमाणिकरण',
    roleLabel: 'इन्जिनियर / प्राविधिक शाखा',
    allowedRoles: ['super_admin', 'admin', 'cao', 'engineer', 'planning_officer'],
  },
  {
    key: 'monitoring_recommended',
    labelNp: '३. अनुगमन समिति सिफारिस',
    roleLabel: 'अनुगमन / योजना शाखा',
    allowedRoles: ['super_admin', 'admin', 'cao', 'planning_officer'],
  },
  {
    key: 'accounts_verified',
    labelNp: '४. आर्थिक प्रशासन (लेखा) जाँच',
    roleLabel: 'लेखा अधिकृत / लेखा शाखा',
    allowedRoles: ['super_admin', 'admin', 'cao', 'accountant'],
  },
  {
    key: 'cao_approved',
    labelNp: '५. प्र.प्र.अ. अन्तिम स्वीकृति',
    roleLabel: 'प्रमुख प्रशासकीय अधिकृत (CAO)',
    allowedRoles: ['super_admin', 'admin', 'cao'],
  },
  {
    key: 'completed',
    labelNp: '६. योजना सम्पन्न तथा फरफारक',
    roleLabel: 'प्र.प्र.अ. / योजना शाखा',
    allowedRoles: ['super_admin', 'admin', 'cao', 'planning_officer'],
  },
];

// Nepali digit converter
export const toNepaliNum = (num: number | string): string => {
  const nepaliDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(num).replace(/\d/g, (d) => nepaliDigits[parseInt(d, 10)]);
};

// Compact Action Button Style helper
export const actionBtnStyle = (color: string, bg: string, border: string): React.CSSProperties => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '3px',
  padding: '3px 5px',
  borderRadius: '5px',
  border: `1px solid ${border}`,
  backgroundColor: bg,
  color: color,
  fontSize: '0.68rem',
  fontWeight: 700,
  cursor: 'pointer',
  height: '24px',
  whiteSpace: 'nowrap',
  boxSizing: 'border-box',
  transition: 'all 0.15s ease',
});

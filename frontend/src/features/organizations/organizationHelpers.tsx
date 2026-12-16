import React from 'react';
import { CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import type { OrgType, OrgStatus } from '../../types/organization';

export const getTypeLabel = (type: OrgType): { label: string; badge: string } => {
  switch (type) {
    case 'cooperative':
      return { label: 'सहकारी संस्था', badge: 'dt-badge-info' };
    case 'ngo':
      return { label: 'गैर-सरकारी संस्था (NGO)', badge: 'dt-badge-success' };
    case 'ingo':
      return { label: 'अन्तर्राष्ट्रिय संस्था (INGO)', badge: 'dt-badge-info' };
    case 'club':
      return { label: 'युवा/खेलकुद क्लब', badge: 'dt-badge-warning' };
    case 'community':
      return { label: 'सामुदायिक संस्था', badge: 'dt-badge-success' };
    case 'government':
      return { label: 'सरकारी निकाय', badge: 'dt-badge-info' };
    default:
      return { label: type, badge: 'dt-badge-warning' };
  }
};

export const getStatusBadge = (status: OrgStatus) => {
  switch (status) {
    case 'active':
      return (
        <span className="dt-badge dt-badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <CheckCircle2 size={12} /> सक्रिय
        </span>
      );
    case 'expired':
      return (
        <span className="dt-badge dt-badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <AlertCircle size={12} /> नवीकरण बाँकी
        </span>
      );
    case 'pending':
      return (
        <span className="dt-badge dt-badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <Clock size={12} /> प्रक्रियामा
        </span>
      );
    default:
      return <span className="dt-badge dt-badge-danger">निष्क्रिय</span>;
  }
};

import React from 'react';
import {
  Camera,
  HardDrive,
  Laptop,
  Monitor,
  Network,
  Printer,
  Server,
  Shield,
  Wifi,
  Zap,
} from 'lucide-react';

export interface ITSummary {
  assets: { total: number; active: number; under_repair: number };
  licenses: { total: number; expiring_soon: number };
  tickets: { open: number; in_progress: number; resolved: number; critical: number };
  network: { total_devices: number; online: number; offline: number };
  digital_services: { total: number; active: number; avg_uptime_percent: number };
  cybersecurity: { total_incidents: number; unresolved: number; critical: number };
  budget: { fiscal_year: string; total_allocated: number; total_spent: number; utilization_percent: number };
}

export interface ITAsset {
  id: string;
  asset_code: string;
  name: string;
  category: string;
  brand_model?: string;
  serial_number?: string;
  purchase_date_bs?: string;
  purchase_price?: number;
  warranty_expiry_bs?: string;
  assigned_to?: string;
  location?: string;
  status: string;
  condition: string;
  remarks?: string;
}

export interface SoftwareLicense {
  id: string;
  software_name: string;
  vendor?: string;
  license_key?: string;
  license_type: string;
  seats: number;
  purchase_date_bs?: string;
  expiry_date_bs?: string;
  annual_cost?: number;
  assigned_to?: string;
  status: string;
  remarks?: string;
}

export interface SupportTicket {
  id: string;
  ticket_no: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  raised_by: string;
  raised_department?: string;
  assigned_to?: string;
  status: string;
  resolution_notes?: string;
  created_at_bs?: string;
  resolved_at_bs?: string;
}

export interface NetworkDevice {
  id: string;
  device_name: string;
  device_type: string;
  ip_address?: string;
  mac_address?: string;
  location?: string;
  vlan?: string;
  isp_provider?: string;
  bandwidth_mbps?: number;
  status: string;
  last_checked_bs?: string;
  remarks?: string;
}

export interface DigitalService {
  id: string;
  service_name: string;
  service_type: string;
  url?: string;
  responsible_officer?: string;
  launch_date_bs?: string;
  status: string;
  uptime_percent?: number;
  monthly_users?: number;
  remarks?: string;
}

export interface CyberLog {
  id: string;
  log_type: string;
  severity: string;
  source_ip?: string;
  target_system?: string;
  action_taken?: string;
  detected_at_bs?: string;
  resolved: boolean;
  remarks?: string;
}

export interface BudgetItem {
  id: string;
  fiscal_year: string;
  head: string;
  budget_allocated: number;
  budget_spent: number;
  remarks?: string;
}

export interface ITStaff {
  id: string;
  name: string;
  designation: string;
  level: string;
  qualifications: string;
  phone: string;
  email: string;
  join_date_bs: string;
  responsibilities: string[];
}

export type ITTabType =
  | 'overview'
  | 'assets'
  | 'licenses'
  | 'tickets'
  | 'network'
  | 'services'
  | 'cyber'
  | 'budget'
  | 'staff';

export type ITModalType =
  | 'asset'
  | 'license'
  | 'ticket'
  | 'network'
  | 'service'
  | 'cyber'
  | 'budget'
  | 'staff'
  | null;

export function getAssetIcon(category: string, size = 22): React.ReactNode {
  const c = category.toLowerCase();
  if (c.includes('laptop')) return <Laptop size={size} />;
  if (c.includes('printer')) return <Printer size={size} />;
  if (c.includes('server')) return <Server size={size} />;
  if (c.includes('network') || c.includes('router') || c.includes('switch')) return <Network size={size} />;
  if (c.includes('ups')) return <Zap size={size} />;
  if (c.includes('cctv') || c.includes('camera')) return <Camera size={size} />;
  if (c.includes('storage') || c.includes('nas')) return <HardDrive size={size} />;
  return <Monitor size={size} />;
}

export function getStatusBadge(status: string) {
  if (status.includes('सक्रिय') || status.includes('Online') || status.includes('Active') || status.includes('समाधान'))
    return <span className="it-badge it-badge-active"><span className="it-pulse" />सक्रिय</span>;
  if (status.includes('मर्मत') || status.includes('Repair'))
    return <span className="it-badge it-badge-repair">मर्मत सुधार</span>;
  if (status.includes('प्रगति') || status.includes('Progress'))
    return <span className="it-badge it-badge-progress">प्रगतिमा</span>;
  if (status.includes('म्याद सकिँदै') || status.includes('Expiring'))
    return <span className="it-badge it-badge-expiring">⚠ म्याद सकिँदै</span>;
  if (status.includes('खुला') || status.includes('Open'))
    return <span className="it-badge it-badge-open">खुला</span>;
  if (status.includes('अफलाइन') || status.includes('Offline'))
    return <span className="it-badge it-badge-critical">● अफलाइन</span>;
  return <span className="it-badge it-badge-info">{status}</span>;
}

export function getPriorityClass(priority: string): string {
  if (priority.includes('अत्यावश्यक') || priority.includes('Critical')) return 'it-priority-critical';
  if (priority.includes('उच्च') || priority.includes('High')) return 'it-priority-high';
  if (priority.includes('मध्यम') || priority.includes('Medium')) return 'it-priority-medium';
  return 'it-priority-low';
}

export function getSeverityClass(severity: string): string {
  if (severity.includes('अत्यावश्यक') || severity.includes('Critical')) return 'it-sev-critical';
  if (severity.includes('उच्च') || severity.includes('High')) return 'it-sev-high';
  if (severity.includes('मध्यम') || severity.includes('Medium')) return 'it-sev-medium';
  return 'it-sev-low';
}

export function formatNPR(val: number | undefined): string {
  if (!val && val !== 0) return '—';
  return `रू ${val.toLocaleString('en-IN')}`;
}

export function getNetworkDeviceIcon(type: string, size = 22): React.ReactNode {
  const t = type.toLowerCase();
  if (t.includes('router')) return <Wifi size={size} />;
  if (t.includes('switch')) return <Network size={size} />;
  if (t.includes('firewall')) return <Shield size={size} />;
  if (t.includes('server')) return <Server size={size} />;
  if (t.includes('camera') || t.includes('cctv')) return <Camera size={size} />;
  if (t.includes('nas') || t.includes('storage')) return <HardDrive size={size} />;
  return <Wifi size={size} />;
}

export type SuperAdminTab =
  | 'dashboard'
  | 'municipalities'
  | 'users'
  | 'roles'
  | 'fiscal-year'
  | 'mdm'
  | 'document-archive'
  | 'sifaris'
  | 'project-lifecycle'
  | 'asset-twin'
  | 'settings';

export interface SystemSettingsState {
  platformName: string;
  googleClientId: string;
  maintenanceMode: boolean;
  autoBackupDaily: boolean;
  smsGatewayEnabled: boolean;
  aiServiceStatus: string;
}

export interface Tenant {
  id: string;
  nameNp: string;
  nameEn: string;
  subdomain: string;
  province?: string;
  district?: string;
  adminEmail?: string;
  status: 'active' | 'inactive';
}

export interface UserItem {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
  tenantId?: string;
  wardNumber?: number;
}

export interface FiscalYear {
  name: string;
  startBs: string;
  startAd: string;
  endBs: string;
  endAd: string;
  isActive: boolean;
}

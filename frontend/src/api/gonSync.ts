import { api } from './client';

export interface GonColumnSpec {
  key: string;
  label: string;
  aliases: string[];
}

export interface GonConnectorConfig {
  id?: string;
  systemCode: string;
  systemNameNp: string;
  systemNameEn: string;
  syncMode: 'dual' | 'excel_only' | 'api_only';
  apiBaseUrl: string;
  orgUnitOrPalikaCode: string;
  authType: 'none' | 'api_key' | 'bearer' | 'basic';
  authUsername?: string;
  hasApiToken: boolean;
  apiTokenMasked: string;
  isEnabled: boolean;
  lastSyncedAt?: string | null;
  lastSyncStatus?: string | null;
  lastSyncMessage?: string | null;
}

export interface GonSystemSpec {
  systemCode: string;
  systemNameNp: string;
  systemNameEn: string;
  ministryNp: string;
  targetModule: string;
  supportsExcelImport: boolean;
  supportsApiSync: boolean;
  defaultApiUrl: string;
  columns: GonColumnSpec[];
  sampleRow: Record<string, any>;
  internalRecordCount: number;
  connector: GonConnectorConfig;
}

export interface GonPreviewRow {
  rowIndex: number;
  action: 'insert' | 'update' | 'error';
  error: string | null;
  normalized: Record<string, any>;
}

export interface GonSyncLogItem {
  id: string;
  systemCode: string;
  direction: string;
  channel: string;
  fiscalYear?: string;
  fileName?: string;
  totalRows: number;
  insertedCount: number;
  updatedCount: number;
  skippedCount: number;
  errorCount: number;
  status: string;
  summaryMessage?: string;
  executedByName?: string;
  createdAt?: string;
}

export const gonSyncApi = {
  getCatalog: (): Promise<{ systems: GonSystemSpec[]; activeFiscalYear: string }> =>
    api.get('/gon-sync/catalog'),

  updateConnector: (systemCode: string, payload: Record<string, any>): Promise<GonConnectorConfig> =>
    api.put(`/gon-sync/connectors/${systemCode}`, payload),

  testConnection: (
    systemCode: string
  ): Promise<{ systemCode: string; url: string; reachable: boolean; httpStatus: number | null; message: string }> =>
    api.post(`/gon-sync/connectors/${systemCode}/test-connection`, {}),

  previewImport: (payload: {
    systemCode: string;
    fiscalYear: string;
    rows: Record<string, any>[];
  }): Promise<{
    systemCode: string;
    fiscalYear: string;
    summary: { total: number; insert: number; update: number; error: number };
    rows: GonPreviewRow[];
  }> => api.post('/gon-sync/import/preview', payload),

  commitImport: (payload: {
    systemCode: string;
    fiscalYear: string;
    fileName?: string;
    channel?: string;
    rows: Record<string, any>[];
  }): Promise<{ success: boolean; inserted: number; updated: number; errors: any[]; log: GonSyncLogItem }> =>
    api.post('/gon-sync/import/commit', payload),

  exportPortalData: (
    systemCode: string,
    limit = 500
  ): Promise<{
    systemCode: string;
    systemNameNp: string;
    columns: GonColumnSpec[];
    sampleRow: Record<string, any>;
    totalExported: number;
    rows: Record<string, any>[];
  }> => api.get(`/gon-sync/export/${systemCode}`, { params: { limit } }),

  getLogs: (systemCode?: string): Promise<{ items: GonSyncLogItem[] }> =>
    api.get('/gon-sync/logs', { params: systemCode && systemCode !== 'all' ? { system_code: systemCode } : undefined }),
};

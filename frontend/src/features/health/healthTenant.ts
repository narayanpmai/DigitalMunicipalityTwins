import { useTenant } from '../../context/TenantContext';
import { toNepaliNumber } from './healthDisplay';

/**
 * Tenant-driven hospital identity for the Health / HIMS module.
 *
 * Every value comes from `TenantContext` (backed by PostgreSQL system settings)
 * so that the UI is not tied to any single municipality. No Panchpokhari /
 * 15-bed text is hard-coded anywhere in the module.
 */
export interface HealthTenantInfo {
  tenantId: string;
  palikaName: string;
  hospitalName: string;
  facilityType: string;
  hospitalHead: string;
  hibFacilityCode: string;
  dhis2OrgUnitId: string;
  activeFiscalYear: string;
  address: string;
  district: string;
  province: string;
  bedCount: number;
  bedLabel: string;
  facilityLabel: string;
}

export const useHealthTenant = (): HealthTenantInfo => {
  const { tenantId, settings } = useTenant();

  const palikaName = settings?.palika_name || settings?.palika_name_en || tenantId || '';
  const facilityType = settings?.facility_type || settings?.hospital_type || '';
  const hospitalName =
    settings?.hospital_name ||
    settings?.health_facility_name ||
    (facilityType ? `${palikaName} ${facilityType}` : palikaName);
  const hospitalHead = settings?.hospital_head || settings?.hospital_in_charge || '';
  const hibFacilityCode = settings?.hib_facility_code || settings?.hib_code || '';
  const dhis2OrgUnitId = settings?.dhis2_org_unit_id || settings?.dhis2OrgUnitId || '';
  const bedCount = Number(settings?.hospital_beds || settings?.total_beds || 0) || 0;

  const bedLabel = bedCount > 0 ? `${toNepaliNumber(bedCount)}-शय्या` : '';
  const facilityLabel = [hospitalName, bedLabel].filter(Boolean).join(' ');

  return {
    tenantId,
    palikaName,
    hospitalName: hospitalName || 'स्वास्थ्य संस्था',
    facilityType,
    hospitalHead,
    hibFacilityCode,
    dhis2OrgUnitId,
    activeFiscalYear: settings?.active_fiscal_year || '',
    address: settings?.address || '',
    district: settings?.district || '',
    province: settings?.province || '',
    bedCount,
    bedLabel,
    facilityLabel,
  };
};

export default useHealthTenant;

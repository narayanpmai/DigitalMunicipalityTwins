import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { PublicSettings, TenantContextType } from '../types/tenant';
import { tenantApi } from '../api/tenant';
import { getTenantId } from '../api/client';
import { setActiveTenantWardCount } from '../hooks/useTenantWards';
import {
  getTenantPackage,
  isTenantFeatureAllowed,
  isTenantPathAllowed,
} from '../config/tenantModules';

// ─── Per-tenant default settings (module-level constants) ────────────────────
const TENANT_DEFAULTS: Record<string, Partial<PublicSettings>> = {
  panchpokhari: {
    palika_name: 'पाँचपोखरी थाङपाल गाउँपालिका',
    palika_name_en: 'Panchpokhari Thangpal Rural Municipality',
    local_gov_type: 'स्थानीय सरकार',
    office_title: 'गाउँकार्यपालिकाको कार्यालय',
    location: 'थाङ्पालधाप, सिन्धुपाल्चोक',
    slogan: '“शिक्षा, स्वास्थ्य, कृषि र पर्यटन: समृद्ध पाँचपोखरीको मूलधन”',
    province: 'बागमती प्रदेश',
    province_country: 'वाग्मती प्रदेश, नेपाल',
    district: 'सिन्धुपाल्चोक',
    headquarters: 'थाङ्पालधाप, मानेखर्क',
    established_year: '२०७३',
    email: 'ito.panchpokharithangpalmun@gmail.com',
    phone: '+9779851109808',
    website: 'http://panchpokharithangpalmun.gov.np/',
    address: 'गाउँ कार्यपालिकाको कार्यालय, थाङ्पालधाप, सिन्धुपाल्चोक',
    total_wards: 8,
    active_fiscal_year: '२०८३/०८४',
    logo_url: '/panchpokhari-logo.png',
    emblem_url: '/emblem-of-nepal.png',
    letterhead_primary_color: '#dc2626',
    letterhead_alignment: 'center',
    letterhead_font_family: 'Mukta',
    letterhead_show_nepal_sambat: 'true',
    letterhead_show_qr: 'true',
  },
  helambu: {
    palika_name: 'हेलम्बु गाउँपालिका',
    palika_name_en: 'Helambu Rural Municipality',
    slogan: 'प्रकृति, संस्कृति र समृद्धिको पालिका',
    province: 'बागमती प्रदेश',
    district: 'सिन्धुपाल्चोक',
    headquarters: 'मेलम्ची',
    email: 'info@helambu.gov.np',
    phone: '',
    website: 'https://helambu.gov.np',
    address: 'गाउँ कार्यपालिकाको कार्यालय, हेलम्बु, सिन्धुपाल्चोक',
    total_wards: 7,
    logo_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png',
  },
  melamchi: {
    palika_name: 'मेलम्ची नगरपालिका',
    palika_name_en: 'Melamchi Municipality',
    slogan: 'मेलम्ची नगर समृद्धिको आधार – कृषि, पर्यटन, उद्योग र जलाधार',
    province: 'बागमती प्रदेश',
    district: 'सिन्धुपाल्चोक',
    headquarters: 'मेलम्ची',
    email: 'info@melamchimun.gov.np',
    phone: '',
    website: 'https://melamchimun.gov.np',
    address: 'नगर कार्यपालिकाको कार्यालय, मेलम्ची, सिन्धुपाल्चोक',
    total_wards: 12,
    logo_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png',
  },
  melamchimunicipality: {
    palika_name: 'मेलम्ची नगरपालिका',
    palika_name_en: 'Melamchi Municipality',
    slogan: 'मेलम्ची नगर समृद्धिको आधार – कृषि, पर्यटन, उद्योग र जलाधार',
    province: 'बागमती प्रदेश',
    district: 'सिन्धुपाल्चोक',
    headquarters: 'मेलम्ची',
    email: 'info@melamchimun.gov.np',
    phone: '',
    website: 'https://melamchimun.gov.np',
    address: 'नगर कार्यपालिकाको कार्यालय, मेलम्ची, सिन्धुपाल्चोक',
    total_wards: 12,
    logo_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png',
  },
  indrawati: {
    palika_name: 'इन्द्रावती गाउँपालिका',
    palika_name_en: 'Indrawati Rural Municipality',
    slogan: 'सेवा र विकासको पालिका',
    province: 'बागमती प्रदेश',
    district: 'सिन्धुपाल्चोक',
    headquarters: 'चौतारा',
    email: 'info@indrawati.gov.np',
    phone: '',
    website: '',
    address: 'गाउँ कार्यपालिकाको कार्यालय, इन्द्रावती, सिन्धुपाल्चोक',
    total_wards: 6,
    logo_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png',
  },
  benighatrorang: {
    palika_name: 'बेनिघाट रोराङ्ग गाउँपालिका',
    palika_name_en: 'Benighat Rorang Rural Municipality',
    slogan: 'कृषि, पर्यटन र पूर्वाधार: समृद्ध बेनीघाट रोराङ्गको आधार',
    province: 'बागमती प्रदेश',
    district: 'धादिङ',
    headquarters: 'विशालटार, धादिङ',
    email: 'benighatrorangmun@gmail.com',
    phone: '०१०-५२९००१',
    website: 'https://benighatrorangmun.gov.np',
    address: 'गाउँ कार्यपालिकाको कार्यालय, विशालटार, धादिङ',
    total_wards: 10,
    logo_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png',
  },
  khadadevi: {
    palika_name: 'खाँडादेवी गाउँपालिका',
    palika_name_en: 'Khandadevi Rural Municipality',
    slogan: 'सुन्दर, सभ्य र समृद्ध खाँडादेवी !!!',
    province: 'बागमती प्रदेश',
    district: 'रामेछाप',
    headquarters: 'माकादुम, रामेछाप',
    email: 'khandadevimunicipality@gmail.com',
    phone: '०६०-४२०१०६',
    website: 'https://khandadevimun.gov.np',
    address: 'गाउँ कार्यपालिकाको कार्यालय, माकादुम, रामेछाप',
    total_wards: 9,
    logo_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png',
  },
  khandadevi: {
    palika_name: 'खाँडादेवी गाउँपालिका',
    palika_name_en: 'Khandadevi Rural Municipality',
    slogan: 'सुन्दर, सभ्य र समृद्ध खाँडादेवी !!!',
    province: 'बागमती प्रदेश',
    district: 'रामेछाप',
    headquarters: 'माकादुम, रामेछाप',
    email: 'khandadevimunicipality@gmail.com',
    phone: '०६०-४२०१०६',
    website: 'https://khandadevimun.gov.np',
    address: 'गाउँ कार्यपालिकाको कार्यालय, माकादुम, रामेछाप',
    total_wards: 9,
    logo_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png',
  },
  gaushala: {
    palika_name: 'गौशाला नगरपालिका',
    palika_name_en: 'Gaushala Municipality',
    slogan: 'कृषि, उद्योग र समृद्धिको सहर: हाम्रो गौशाला नगर',
    province: 'मधेश प्रदेश',
    district: 'महोत्तरी',
    headquarters: 'गौशाला बजार, महोत्तरी',
    email: 'gaushalamun@gmail.com',
    phone: '०४४-५८०१११',
    website: 'https://gaushalamun.gov.np',
    address: 'नगर कार्यपालिकाको कार्यालय, गौशाला, महोत्तरी, मधेश प्रदेश',
    total_wards: 12,
    logo_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png',
  },
  gaushalamun: {
    palika_name: 'गौशाला नगरपालिका',
    palika_name_en: 'Gaushala Municipality',
    slogan: 'कृषि, उद्योग र समृद्धिको सहर: हाम्रो गौशाला नगर',
    province: 'मधेश प्रदेश',
    district: 'महोत्तरी',
    headquarters: 'गौशाला बजार, महोत्तरी',
    email: 'gaushalamun@gmail.com',
    phone: '०४४-५८०१११',
    website: 'https://gaushalamun.gov.np',
    address: 'नगर कार्यपालिकाको कार्यालय, गौशाला, महोत्तरी, मधेश प्रदेश',
    total_wards: 12,
    logo_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png',
  },
  galchhi: {
    palika_name: 'गल्छी गाउँपालिका',
    palika_name_en: 'Galchhi Rural Municipality',
    slogan: 'कृषि, पर्यटन र पूर्वाधार: समृद्ध गल्छीको आधार',
    province: 'बागमती प्रदेश',
    district: 'धादिङ',
    headquarters: 'बैरेनी, धादिङ',
    email: 'galchhimun@gmail.com',
    phone: '०१०-४०००११',
    website: 'https://galchhimun.gov.np',
    address: 'गाउँ कार्यपालिकाको कार्यालय, बैरेनी, धादिङ',
    total_wards: 8,
    logo_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png',
  },
  ramechhap: {
    palika_name: 'रामेछाप नगरपालिका',
    palika_name_en: 'Ramechhap Municipality',
    local_gov_type: 'स्थानीय सरकार',
    office_title: 'नगर कार्यपालिकाको कार्यालय',
    location: 'रामेछाप बजार, रामेछाप',
    slogan: '“शिक्षा, स्वास्थ्य, कृषि, खानेपानी, पर्यटन र पूर्वाधार, समुन्नत र समृद्ध रामेछाप निर्माणको आधार।”',
    province: 'बागमती प्रदेश',
    province_country: 'बागमती प्रदेश, नेपाल',
    district: 'रामेछाप',
    headquarters: 'रामेछाप बजार',
    established_year: '२०७३',
    email: 'ramechhapmun@gmail.com',
    phone: '९८५४०४३५२८ / ०४८-४००११६',
    fax: '०४८-४००११७',
    website: 'https://ramechhapmun.gov.np/',
    address: 'नगर कार्यपालिकाको कार्यालय, रामेछाप बजार, रामेछाप, बागमती प्रदेश',
    total_wards: 9,
    logo_url: 'https://lgwebprimarycdn.gov.np/media/logo/logo%20Nagar%20remove%20bg_xnpspgl.png',
    emblem_url: '/emblem-of-nepal.png',
    emergency_police: '१०० / ०४८-५४००९९',
    emergency_ambulance: '१०२ / ०४८-५४००४३',
    emergency_fire: '१०१',
    emergency_disaster: '११४४ / ९८५४०५७७७७',
  },
  ramechhapmun: {
    palika_name: 'रामेछाप नगरपालिका',
    palika_name_en: 'Ramechhap Municipality',
    local_gov_type: 'स्थानीय सरकार',
    office_title: 'नगर कार्यपालिकाको कार्यालय',
    location: 'रामेछाप बजार, रामेछाप',
    slogan: '“शिक्षा, स्वास्थ्य, कृषि, खानेपानी, पर्यटन र पूर्वाधार, समुन्नत र समृद्ध रामेछाप निर्माणको आधार।”',
    province: 'बागमती प्रदेश',
    province_country: 'बागमती प्रदेश, नेपाल',
    district: 'रामेछाप',
    headquarters: 'रामेछाप बजार',
    established_year: '२०७३',
    email: 'ramechhapmun@gmail.com',
    phone: '९८५४०४३५२८ / ०४८-४००११६',
    fax: '०४८-४००११७',
    website: 'https://ramechhapmun.gov.np/',
    address: 'नगर कार्यपालिकाको कार्यालय, रामेछाप बजार, रामेछाप, बागमती प्रदेश',
    total_wards: 9,
    logo_url: 'https://lgwebprimarycdn.gov.np/media/logo/logo%20Nagar%20remove%20bg_xnpspgl.png',
    emblem_url: '/emblem-of-nepal.png',
    emergency_police: '१०० / ०४८-५४००९९',
    emergency_ambulance: '१०२ / ०४८-५४००४३',
    emergency_fire: '१०१',
    emergency_disaster: '११४४ / ९८५४०५७७७७',
  },
};


const COMMON_DEFAULTS: Partial<PublicSettings> = {
  active_fiscal_year: '२०८३/०८४',
  chief_officer_title: 'प्रमुख प्रशासकीय अधिकृत',
  local_gov_type: 'स्थानीय सरकार',
  office_title: 'गाउँकार्यपालिकाको कार्यालय',
  province_country: 'वाग्मती प्रदेश, नेपाल',
  established_year: '२०७३',
  letterhead_primary_color: '#dc2626',
  letterhead_alignment: 'center',
  letterhead_font_family: 'Mukta',
  letterhead_show_nepal_sambat: 'true',
  letterhead_show_qr: 'true',
  emergency_ambulance: '१०२',
  emergency_police: '१००',
  emergency_fire: '१०१',
  emergency_disaster: '११४४',
  emblem_url: '/emblem-of-nepal.png',
};
// ─────────────────────────────────────────────────────────────────────────────

const TenantContext = createContext<TenantContextType | undefined>(undefined);

const getEffectiveTenantId = (): string => {
  return getTenantId();
};

export const TenantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tenantId, setTenantIdState] = useState<string>(getEffectiveTenantId());
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const setTenantId = (newId: string) => {
    localStorage.setItem('tenant_id', newId);
    setTenantIdState(newId);
    window.dispatchEvent(new CustomEvent('tenantChanged', { detail: { tenantId: newId } }));
  };

  const fetchSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      // Tenant-specific defaults (fallback only for panchpokhari or configured tenants)
      const tenantDefaults = TENANT_DEFAULTS[tenantId] || (tenantId === 'panchpokhari' || !tenantId ? TENANT_DEFAULTS['panchpokhari'] : {});

      // Check localStorage override for this specific tenant
      const savedOverride = localStorage.getItem(`palika_settings_${tenantId}`);
      let localData: Partial<PublicSettings> = {};
      if (savedOverride) {
        try { localData = JSON.parse(savedOverride); } catch {}
      }

      // Fetch from backend — x-tenant-id header is set by getTenantId() in client.ts
      const remoteData = await tenantApi.getPublicSettings().catch(() => ({} as PublicSettings));

      // Guard against stale localStorage override from earlier municipality/gaunpalika setup
      if (
        (tenantId === 'ramechhap' || tenantId === 'ramechhapmun') &&
        localData.palika_name &&
        localData.palika_name.includes('गाउँपालिका') &&
        remoteData?.palika_name?.includes('नगरपालिका')
      ) {
        delete localData.palika_name;
        delete localData.office_title;
      }

      // Merge priority: common < tenant defaults < backend < local override (backend active_fiscal_year wins on load)
      const merged: PublicSettings = {
        ...COMMON_DEFAULTS,
        ...tenantDefaults,
        ...remoteData,
        ...localData,
        ...(remoteData?.active_fiscal_year ? { active_fiscal_year: remoteData.active_fiscal_year } : {}),
      } as PublicSettings;

      // Replace legacy placeholder phone/fax values if persisted in DB or localStorage
      if (merged.phone === '०११-६९०१२३' || merged.phone === '011-690123') {
        merged.phone = '९७४९३२६६०६';
      }
      if (merged.fax === '०११-६९०१२४' || merged.fax === '011-690124') {
        delete merged.fax;
      }

      // Ensure Municipalities don't accidentally display "गाउँकार्यपालिकाको कार्यालय"
      if (
        merged.palika_name &&
        merged.palika_name.includes('नगरपालिका') &&
        !merged.palika_name.includes('गाउँपालिका') &&
        (!merged.office_title || merged.office_title.includes('गाउँकार्यपालिका') || merged.office_title.includes('गाउँ कार्यपालिका'))
      ) {
        merged.office_title = 'नगर कार्यपालिकाको कार्यालय';
      }

      setSettings(merged);
      const palika = merged.palika_name || remoteData?.palika_name || tenantDefaults?.palika_name || 'Municipal Digital Twins';
      document.title = `${palika} — Municipal Digital Twins`;

    } catch (err) {
      console.error('Failed to load municipal settings:', err);
    } finally {
      setIsLoading(false);
    }
  }, [tenantId]);

  const reloadSettings = async () => {
    await fetchSettings();
  };

  const updateSettings = async (updates: Record<string, string>): Promise<boolean> => {
    try {
      // 1. Persist to backend
      let backendSuccess = false;
      await tenantApi.updateBulkSettings(updates)
        .then(() => {
          backendSuccess = true;
        })
        .catch((err) => {
          console.warn('Backend update bulk warning (will persist locally):', err);
        });

      // 2. Persist locally for immediate instant reactivity
      try {
        const currentOverride = JSON.parse(localStorage.getItem(`palika_settings_${tenantId}`) || '{}');
        const newOverride = { ...currentOverride, ...updates };
        localStorage.setItem(`palika_settings_${tenantId}`, JSON.stringify(newOverride));
      } catch (storageErr) {
        console.warn('Local storage save failed (likely quota exceeded for large images). Continuing...', storageErr);
        // If backend also failed, then we truly failed.
        if (!backendSuccess) {
          throw new Error('Both backend and local storage failed to save settings.');
        }
      }

      // 3. Update React state immediately
      setSettings((prev) => {
        const next = { ...(prev || {}), ...updates } as PublicSettings;
        if (next.palika_name) {
          document.title = `${next.palika_name} — Municipal Digital Twins`;
        }
        return next;
      });

      // 4. Notify all components and windows
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('palika-settings-updated'));
      }

      return true;
    } catch (e) {
      console.error('updateSettings error:', e);
      return false;
    }
  };

  useEffect(() => {
    fetchSettings();

    const handleSync = () => {
      fetchSettings();
    };

    // ✅ Re-sync tenant when user logs in/out (p5_user changes in localStorage)
    const handleAuthChange = () => {
      const newTenant = getEffectiveTenantId();
      if (newTenant !== tenantId) {
        setTenantIdState(newTenant);
        localStorage.setItem('tenant_id', newTenant);
      }
    };

    // Keep settings.active_fiscal_year in sync with Top Navbar / FiscalYearContext
    const handleFiscalYearChanged = (e: Event) => {
      const fy = (e as CustomEvent)?.detail?.fiscalYear;
      if (!fy) return;
      setSettings((prev) => (prev ? { ...prev, active_fiscal_year: fy } : prev));
      try {
        const key = `palika_settings_${tenantId}`;
        const cur = JSON.parse(localStorage.getItem(key) || '{}');
        localStorage.setItem(key, JSON.stringify({ ...cur, active_fiscal_year: fy }));
      } catch {}
    };

    window.addEventListener('storage', handleSync);
    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('palika-settings-updated', handleSync);
    window.addEventListener('fiscalYearChanged', handleFiscalYearChanged);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('palika-settings-updated', handleSync);
      window.removeEventListener('fiscalYearChanged', handleFiscalYearChanged);
    };
  }, [fetchSettings, tenantId]);


  useEffect(() => {
    if (settings?.total_wards) {
      setActiveTenantWardCount(Number(settings.total_wards));
    }
  }, [settings?.total_wards]);

  const tenantPkg = getTenantPackage(tenantId);
  const isRestrictedPackage = !!tenantPkg;
  const allowedFeatures = tenantPkg ? tenantPkg.allowedFeatures : null;
  const isFeatureAllowed = useCallback(
    (featureId?: string) => isTenantFeatureAllowed(tenantId, featureId),
    [tenantId],
  );
  const isPathAllowed = useCallback(
    (path?: string) => isTenantPathAllowed(tenantId, path),
    [tenantId],
  );

  return (
    <TenantContext.Provider
      value={{
        tenantId,
        setTenantId,
        settings,
        isLoading,
        reloadSettings,
        updateSettings,
        isRestrictedPackage,
        allowedFeatures,
        isFeatureAllowed,
        isPathAllowed,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
};

export const useTenant = (): TenantContextType => {
  const context = useContext(TenantContext);
  if (!context) {
    throw new Error('useTenant must be used within a TenantProvider');
  }
  return context;
};

import React from 'react';

export interface Ward {
    id: string;
    ward_number: number;
    ward_name_np?: string;
    contact_number?: string;
    phone?: string;
    chairperson?: string;
    office_location?: string;
    population?: number;
    households?: number;
    area_sq_km?: number;
    schools?: number;
    health_posts?: number;
}

export interface Household {
    id: string;
    household_number?: string;
    household_no?: string;
    ward_id?: string;
    ward_number?: number;
    head_of_household_name?: string;
    tole?: string;
    contact_phone?: string;
    water_source?: string;
    sanitation_type?: string;
    ethnicity?: string;
    head_gender?: string;
    family_members_count?: number;
    gps_lat?: number;
    gps_lon?: number;
}

export interface Citizen {
    id: string;
    first_name: string;
    middle_name?: string;
    last_name: string;
    full_name_en?: string;
    first_name_np?: string;
    last_name_np?: string;
    dob_bs?: string;
    date_of_birth_bs?: string;
    gender?: string;
    national_id?: string;
    citizenship_no?: string;
    mobile_no?: string;
    relationship_to_head?: string;
}

export interface MDMOrganization {
    id: string;
    org_type: string;
    name: string;
    registration_no?: string;
    address_id?: string;
    contact_person?: string;
    phone?: string;
    established_date_bs?: string;
    tenant_id?: string;
    created_at?: string;
}

export interface MDMInfrastructure {
    id: string;
    infra_type: string;
    name: string;
    ward_id?: string;
    length_or_capacity?: string;
    built_year?: string;
    geometry_geojson?: any;
    status?: string;
    tenant_id?: string;
    created_at?: string;
}

export interface MDMAsset {
    id: string;
    asset_category: string;
    asset_name: string;
    specification?: string;
    purchase_date?: string;
    cost?: number;
    condition?: string;
    assigned_to?: string;
    tenant_id?: string;
    created_at?: string;
}

export interface MDMDemographicCategory {
    id: string;
    code: string;
    name: string;
    nameEn?: string;
    description?: string;
    indicatorCount?: number;
}

export interface MDMBaselineIndicator {
    id: string;
    nameEn: string;
    nameNp: string;
    category: string;
    subCategory?: string;
    value: number;
    unit?: string;
    fiscalYear?: string;
    target?: number;
    percentage?: number;
    wardNumber?: number;
    verificationStatus?: string;
    createdAt?: string;
}

export interface MDMStats {
    wards: number;
    households: number;
    citizens: number;
    organizations: number;
    infrastructure: number;
    assets: number;
    businesses: number;
    totalAssetValuation: number;
    demographicCategories?: number;
    baselineIndicators?: number;
    totalPopulation?: number;
}

export type MDMTab =
    | 'organization'
    | 'infrastructure'
    | 'asset'
    | 'citizen'
    | 'household'
    | 'ward'
    | 'demographics'
    | 'baseline_indicators';

export const toNepaliDigits = (val: string | number | null | undefined): string => {
    if (val === null || val === undefined || val === '') return '';
    const nepaliDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
    return String(val).replace(/[0-9]/g, (d) => nepaliDigits[parseInt(d, 10)]);
};

export const formatNepaliNumber = (val: number | string | null | undefined): string => {
    if (val === null || val === undefined || val === '') return '०';
    const num = typeof val === 'number' ? val : parseFloat(String(val).replace(/,/g, ''));
    if (isNaN(num)) return toNepaliDigits(String(val));
    const parts = num.toString().split('.');
    const intPart = parts[0];
    const decPart = parts.length > 1 ? '.' + parts[1] : '';
    let lastThree = intPart.substring(intPart.length - 3);
    const otherNumbers = intPart.substring(0, intPart.length - 3);
    if (otherNumbers !== '') {
        lastThree = ',' + lastThree;
    }
    const formatted = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree + decPart;
    return toNepaliDigits(formatted);
};

export const formatCurrency = (val: number): string => {
    if (!val) return 'रु. ०';
    return `रु. ${formatNepaliNumber(val)}`;
};

export const extractGeoCoordinates = (geojson: any): [number, number] | null => {
    if (!geojson) return null;
    try {
        let coords = geojson.coordinates;
        if (!coords || !Array.isArray(coords) || coords.length === 0) return null;

        while (Array.isArray(coords) && coords.length > 0 && Array.isArray(coords[0])) {
            coords = coords[0];
        }

        if (Array.isArray(coords) && coords.length >= 2) {
            const lng = typeof coords[0] === 'number' ? coords[0] : parseFloat(String(coords[0]));
            const lat = typeof coords[1] === 'number' ? coords[1] : parseFloat(String(coords[1]));
            if (!isNaN(lat) && !isNaN(lng)) {
                return [lat, lng];
            }
        }
    } catch (e) {
        console.error('Error parsing coordinates:', e);
    }
    return null;
};

export const formatCoord = (val: any): string => {
    if (val === null || val === undefined) return '';
    const num = typeof val === 'number' ? val : parseFloat(String(val));
    return isNaN(num) ? '' : num.toFixed(3);
};

export const getOrgTypeBadge = (t: string): React.ReactNode => {
    switch (t) {
        case 'school': return <span className="mdm-badge badge-school">🏫 विद्यालय (School)</span>;
        case 'health': return <span className="mdm-badge badge-health">🏥 स्वास्थ्य संस्था (Health)</span>;
        case 'cooperative': return <span className="mdm-badge badge-coop">🤝 सहकारी संस्था (Cooperative)</span>;
        case 'committee': return <span className="mdm-badge badge-committee">👥 उपभोक्ता समिति (Committee)</span>;
        default: return <span className="mdm-badge badge-other">🏢 अन्य संघ-संस्था</span>;
    }
};

export const getInfraTypeBadge = (t: string): React.ReactNode => {
    switch (t) {
        case 'road': return <span className="mdm-badge badge-road">🛣️ सडक (Road)</span>;
        case 'bridge': return <span className="mdm-badge badge-bridge">🌉 पुल (Bridge)</span>;
        case 'water_supply': return <span className="mdm-badge badge-water">🚰 खानेपानी (Water)</span>;
        case 'building': return <span className="mdm-badge badge-building">🏛️ भवन (Building)</span>;
        case 'irrigation': return <span className="mdm-badge badge-irrigation">🌾 सिँचाइ (Irrigation)</span>;
        default: return <span className="mdm-badge badge-other">🏗️ अन्य पूर्वाधार</span>;
    }
};

export const getAssetCategoryBadge = (c: string): React.ReactNode => {
    switch (c) {
        case 'heavy_equipment': return <span className="mdm-badge badge-heavy">🚜 हेभी मेशिनरी (Heavy Eq.)</span>;
        case 'vehicle': return <span className="mdm-badge badge-vehicle">🚑 सवारी साधन (Vehicle)</span>;
        case 'medical_equipment': return <span className="mdm-badge badge-medical">🩺 स्वास्थ्य उपकरण (Medical)</span>;
        case 'it_hardware': return <span className="mdm-badge badge-it">💻 सर्भर तथा IT (Datacenter)</span>;
        case 'disaster_relief_gear': return <span className="mdm-badge badge-disaster">🚁 विपद् तथा ड्रोन (Disaster)</span>;
        default: return <span className="mdm-badge badge-other">📦 पूँजीगत सम्पत्ति</span>;
    }
};

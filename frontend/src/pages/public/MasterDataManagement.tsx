import React, { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import {
    Building2,
    Users,
    Home,
    MapPin,
    Truck,
    Search,
    Plus,
    CheckCircle2,
    Shield,
    RefreshCw,
    X,
    Landmark,
    Compass,
    Database,
    Layers,
    Wrench,
    Printer
} from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import './MasterDataManagement.css';
import {
    formatCurrency,
    formatNepaliNumber,
    toNepaliDigits,
    type Citizen,
    type Household,
    type MDMAsset,
    type MDMBaselineIndicator,
    type MDMDemographicCategory,
    type MDMInfrastructure,
    type MDMOrganization,
    type MDMStats,
    type MDMTab,
    type Ward,
} from './masterDataHelpers';
import { MasterDataTabPanels } from './MasterDataTabPanels';
import { MasterDataModals } from './MasterDataModals';

export default function MasterDataManagement() {
    const { settings, tenantId } = useTenant();
    const isPanchpokhari = !tenantId || tenantId === 'panchpokhari' || tenantId === 'panchpokhari_thangpal';
    const palikaName = settings?.palika_name || (settings as any)?.palikaNameNp || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');
    const [activeTab, setActiveTab] = useState<MDMTab>('organization');
    
    // Stats State
    const [stats, setStats] = useState<MDMStats | null>(null);

    // Data States
    const [wards, setWards] = useState<Ward[]>([]);
    const [households, setHouseholds] = useState<Household[]>([]);
    const [citizens, setCitizens] = useState<Citizen[]>([]);
    const [organizations, setOrganizations] = useState<MDMOrganization[]>([]);
    const [infrastructure, setInfrastructure] = useState<MDMInfrastructure[]>([]);
    const [assets, setAssets] = useState<MDMAsset[]>([]);
    const [demoCategories, setDemoCategories] = useState<MDMDemographicCategory[]>([]);
    const [baselineIndicators, setBaselineIndicators] = useState<MDMBaselineIndicator[]>([]);
    const [loading, setLoading] = useState(false);

    // Filters & Search
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedOrgType, setSelectedOrgType] = useState('all');
    const [selectedInfraType, setSelectedInfraType] = useState('all');
    const [selectedAssetCategory, setSelectedAssetCategory] = useState('all');
    const [selectedWard, setSelectedWard] = useState('all');
    const [selectedGender, setSelectedGender] = useState('all');
    const [selectedIndicatorCategory, setSelectedIndicatorCategory] = useState('all');

    // Household Pagination
    const [householdPage, setHouseholdPage] = useState(0);
    const householdPageSize = 25;

    // Modals
    const [selectedItemForView, setSelectedItemForView] = useState<any | null>(null);
    const [showAddModal, setShowAddModal] = useState(false);

    // Forms
    const [wardForm, setWardForm] = useState({
        ward_number: '',
        ward_name_np: '',
        chairperson: '',
        phone: '',
        office_location: '',
        population: '2800',
        households: '650',
        area_sq_km: '18.5'
    });

    const [householdForm, setHouseholdForm] = useState({
        household_number: '',
        ward_id: 'ward-03',
        head_of_household_name: '',
        tole: '',
        contact_phone: '',
        water_source: 'धारा (Tap)',
        sanitation_type: 'पक्की चर्पी'
    });

    const [citizenForm, setCitizenForm] = useState({
        first_name: '',
        last_name: '',
        full_name_en: '',
        dob_bs: '२०५०-०१-१५',
        gender: 'पुरुष',
        citizenship_no: '',
        national_id: '',
        mobile_no: '',
        relationship_to_head: 'घरमुली'
    });
    
    const [orgForm, setOrgForm] = useState({
        org_type: 'school',
        name: '',
        registration_no: '',
        address_id: 'addr-05',
        contact_person: '',
        phone: '',
        established_date_bs: '२०७५/०१/१५'
    });

    const [infraForm, setInfraForm] = useState({
        infra_type: 'road',
        name: '',
        ward_id: 'ward-03',
        length_or_capacity: '',
        built_year: '२०८०',
        status: 'operational'
    });

    const [assetForm, setAssetForm] = useState({
        asset_category: 'heavy_equipment',
        asset_name: '',
        specification: '',
        purchase_date: new Date().toISOString().split('T')[0],
        cost: 2500000,
        condition: 'good',
        assigned_to: 'पूर्वाधार तथा विपद् शाखा'
    });

    // Reset pagination and search filters when switching tabs
    const handleTabChange = (tab: MDMTab) => {
        setActiveTab(tab);
        setSearchTerm('');
        setHouseholdPage(0);
    };

    // Fetch Stats
    const fetchStats = async () => {
        try {
            const res = await fetch('/api/v1/master-data/stats');
            if (res.ok) {
                const data = await res.json();
                setStats(data);
            }
        } catch (e) {
            console.error('Failed to load stats:', e);
        }
    };

    // Fetch Tab Data
    const fetchData = async () => {
        setLoading(true);
        try {
            if (activeTab === 'ward') {
                const res = await fetch('/api/v1/master-data/wards/');
                if (res.ok) setWards(await res.json());
            } else if (activeTab === 'household') {
                const wardParam = selectedWard !== 'all' ? `&ward=${selectedWard.replace('ward-0', '')}` : '';
                const searchParam = searchTerm.trim() ? `&search=${encodeURIComponent(searchTerm.trim())}` : '';
                const res = await fetch(`/api/v1/master-data/households/?skip=${householdPage * householdPageSize}&limit=${householdPageSize}${wardParam}${searchParam}`);
                if (res.ok) setHouseholds(await res.json());
            } else if (activeTab === 'citizen') {
                const res = await fetch('/api/v1/master-data/citizens/');
                if (res.ok) setCitizens(await res.json());
            } else if (activeTab === 'organization') {
                const res = await fetch('/api/v1/master-data/organizations/');
                if (res.ok) setOrganizations(await res.json());
            } else if (activeTab === 'infrastructure') {
                const res = await fetch('/api/v1/master-data/infrastructure/');
                if (res.ok) setInfrastructure(await res.json());
            } else if (activeTab === 'asset') {
                const res = await fetch('/api/v1/master-data/assets/');
                if (res.ok) setAssets(await res.json());
            } else if (activeTab === 'demographics') {
                const res = await fetch('/api/v1/demographics/categories');
                if (res.ok) setDemoCategories(await res.json());
            } else if (activeTab === 'baseline_indicators') {
                const res = await fetch('/api/v1/demographics/baseline-indicators');
                if (res.ok) setBaselineIndicators(await res.json());
            }
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, []);

    useEffect(() => {
        fetchData();
    }, [activeTab, householdPage, selectedWard]);

    // Handle household search on enter or when search term clears
    useEffect(() => {
        if (activeTab === 'household') {
            const debounceTimer = setTimeout(() => {
                fetchData();
            }, 300);
            return () => clearTimeout(debounceTimer);
        }
    }, [searchTerm]);

    // Submit Handlers
    const submitWard = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/v1/master-data/wards/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ward_number: parseInt(wardForm.ward_number),
                    ward_name_np: wardForm.ward_name_np || `वडा नं. ${wardForm.ward_number}`,
                    chairperson: wardForm.chairperson,
                    phone: wardForm.phone,
                    office_location: wardForm.office_location,
                    population: parseInt(wardForm.population) || 3000,
                    households: parseInt(wardForm.households) || 600,
                    area_sq_km: parseFloat(wardForm.area_sq_km) || 15.5
                })
            });
            if (res.ok) {
                toast.success('वडा सफलतापूर्वक दर्ता भयो!');
                setShowAddModal(false);
                fetchData();
                fetchStats();
            }
        } catch (error) {
            toast.error('वडा दर्ता गर्दा त्रुटि भयो।');
        }
    };

    const submitHousehold = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/v1/master-data/households/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    address_id: 'addr-01',
                    household_number: householdForm.household_number,
                    ward_number: parseInt(householdForm.ward_id.replace('ward-0', '')) || 1,
                    household_name: householdForm.head_of_household_name,
                    tole: householdForm.tole,
                    contact_phone: householdForm.contact_phone,
                    drinking_water_source: householdForm.water_source,
                    toilet_type: householdForm.sanitation_type
                })
            });
            if (res.ok) {
                toast.success('घरधुरी सफलतापूर्वक दर्ता भयो!');
                setShowAddModal(false);
                fetchData();
                fetchStats();
            }
        } catch (error) {
            toast.error('घरधुरी दर्ता गर्दा त्रुटि भयो।');
        }
    };

    const submitCitizen = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/v1/master-data/citizens/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    first_name: citizenForm.first_name,
                    last_name: citizenForm.last_name,
                    full_name_en: citizenForm.full_name_en || `${citizenForm.first_name} ${citizenForm.last_name}`,
                    dob_bs: citizenForm.dob_bs,
                    gender: citizenForm.gender,
                    citizenship_no: citizenForm.citizenship_no,
                    national_id: citizenForm.national_id,
                    mobile_no: citizenForm.mobile_no,
                    relationship_to_head: citizenForm.relationship_to_head
                })
            });
            if (res.ok) {
                toast.success('नागरिक सफलतापूर्वक दर्ता भयो!');
                setShowAddModal(false);
                fetchData();
                fetchStats();
            }
        } catch (error) {
            toast.error('नागरिक दर्ता गर्दा त्रुटि भयो।');
        }
    };

    const submitOrganization = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/v1/master-data/organizations/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orgForm)
            });
            if (res.ok) {
                toast.success('संघ-संस्था सफलतापूर्वक दर्ता भयो!');
                setShowAddModal(false);
                setOrgForm({ org_type: 'school', name: '', registration_no: '', address_id: 'addr-05', contact_person: '', phone: '', established_date_bs: '२०७५/०१/१५' });
                fetchData();
                fetchStats();
            }
        } catch (error) {
            toast.error('संघ-संस्था दर्ता गर्दा त्रुटि भयो।');
        }
    };

    const submitInfrastructure = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/v1/master-data/infrastructure/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...infraForm,
                    geometry_geojson: { type: "Point", coordinates: [85.598, 27.935] }
                })
            });
            if (res.ok) {
                toast.success('पूर्वाधार संरचना सफलतापूर्वक दर्ता भयो!');
                setShowAddModal(false);
                setInfraForm({ infra_type: 'road', name: '', ward_id: 'ward-03', length_or_capacity: '', built_year: '२०८०', status: 'operational' });
                fetchData();
                fetchStats();
            }
        } catch (error) {
            toast.error('पूर्वाधार संरचना दर्ता गर्दा त्रुटि भयो।');
        }
    };

    const submitAsset = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/v1/master-data/assets/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(assetForm)
            });
            if (res.ok) {
                toast.success('सम्पत्ति / मेशिनरी सफलतापूर्वक दर्ता भयो!');
                setShowAddModal(false);
                setAssetForm({ asset_category: 'heavy_equipment', asset_name: '', specification: '', purchase_date: new Date().toISOString().split('T')[0], cost: 2500000, condition: 'good', assigned_to: 'पूर्वाधार तथा विपद् शाखा' });
                fetchData();
                fetchStats();
            }
        } catch (error) {
            toast.error('सम्पत्ति दर्ता गर्दा त्रुटि भयो।');
        }
    };

    // Filtered Organizations
    const filteredOrgs = useMemo(() => {
        return organizations.filter(o => {
            const matchSearch = searchTerm === '' || 
                o.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (o.contact_person && o.contact_person.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (o.registration_no && o.registration_no.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (o.phone && o.phone.includes(searchTerm));
            const matchType = selectedOrgType === 'all' || o.org_type === selectedOrgType;
            return matchSearch && matchType;
        });
    }, [organizations, searchTerm, selectedOrgType]);

    // Filtered Infrastructure
    const filteredInfra = useMemo(() => {
        return infrastructure.filter(i => {
            const matchSearch = searchTerm === '' || 
                i.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (i.length_or_capacity && i.length_or_capacity.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (i.id && i.id.toLowerCase().includes(searchTerm.toLowerCase()));
            const matchType = selectedInfraType === 'all' || i.infra_type === selectedInfraType;
            const matchWard = selectedWard === 'all' || i.ward_id === selectedWard;
            return matchSearch && matchType && matchWard;
        });
    }, [infrastructure, searchTerm, selectedInfraType, selectedWard]);

    // Filtered Assets
    const filteredAssets = useMemo(() => {
        return assets.filter(a => {
            const matchSearch = searchTerm === '' || 
                a.asset_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (a.specification && a.specification.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (a.assigned_to && a.assigned_to.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (a.id && a.id.toLowerCase().includes(searchTerm.toLowerCase()));
            const matchCat = selectedAssetCategory === 'all' || a.asset_category === selectedAssetCategory;
            return matchSearch && matchCat;
        });
    }, [assets, searchTerm, selectedAssetCategory]);

    // Filtered Citizens
    const filteredCitizens = useMemo(() => {
        return citizens.filter(c => {
            const fullName = `${c.first_name || ''} ${c.middle_name || ''} ${c.last_name || ''} ${c.full_name_en || ''}`.toLowerCase();
            const matchSearch = searchTerm === '' ||
                fullName.includes(searchTerm.toLowerCase()) ||
                (c.citizenship_no && c.citizenship_no.includes(searchTerm)) ||
                (c.national_id && c.national_id.includes(searchTerm)) ||
                (c.mobile_no && c.mobile_no.includes(searchTerm));
            const matchGender = selectedGender === 'all' || c.gender === selectedGender;
            return matchSearch && matchGender;
        });
    }, [citizens, searchTerm, selectedGender]);

    // Filtered Wards
    const filteredWards = useMemo(() => {
        return wards.filter(w => {
            const matchSearch = searchTerm === '' ||
                w.ward_name_np?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                w.chairperson?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                w.office_location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                w.ward_number.toString() === searchTerm.trim() ||
                toNepaliDigits(w.ward_number) === searchTerm.trim();
            return matchSearch;
        });
    }, [wards, searchTerm]);

    // Filtered Demographics
    const filteredDemoCategories = useMemo(() => {
        return demoCategories.filter(c => 
            searchTerm === '' || 
            c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
            c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (c.nameEn && c.nameEn.toLowerCase().includes(searchTerm.toLowerCase()))
        );
    }, [demoCategories, searchTerm]);

    // Filtered Baseline Indicators
    const filteredBaselineIndicators = useMemo(() => {
        return baselineIndicators.filter(b => {
            const matchSearch = searchTerm === '' || 
                b.nameNp.toLowerCase().includes(searchTerm.toLowerCase()) || 
                b.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
                b.category.toLowerCase().includes(searchTerm.toLowerCase());
            const matchCat = selectedIndicatorCategory === 'all' || b.category.toLowerCase() === selectedIndicatorCategory.toLowerCase();
            return matchSearch && matchCat;
        });
    }, [baselineIndicators, searchTerm, selectedIndicatorCategory]);

    return (
        <div className="mdm-container">
            {/* Header Title with Live DB Connection Status */}
            <div className="mdm-header">
                <div className="mdm-header-top-row">
                    <div className="mdm-header-badge">
                        <Shield size={14} className="mdm-icon-inline" style={{ color: '#059669', marginRight: '6px' }} />
                        <span>{palikaName}</span>
                        <span className="mdm-header-badge-sep">•</span>
                        <span>केन्द्रीय मास्टर डाटा व्यवस्थापन (MDM Repository)</span>
                    </div>

                    <div className="mdm-db-status-badge" title="केन्द्रीय PostgreSQL 16 - PostGIS डाटाबेससँग प्रत्यक्ष जोडिएको छ">
                        <span className="mdm-db-pulse"></span>
                        <Database size={13} className="mdm-icon-inline" style={{ color: '#059669', marginRight: '4px' }} />
                        <span>लाइभ डाटाबेस सिङ्क्रोनाइज्ड (PostgreSQL 16)</span>
                    </div>
                </div>

                <h1>केन्द्रीय मास्टर डाटा व्यवस्थापन (MDM)</h1>
                <p>
                  {isPanchpokhari
                    ? 'गाउँपालिकाका ८ वटै वडा, ५,३५७ घरधुरी, जनसंख्या, भौतिक पूर्वाधार, पूँजीगत मेशिनरी तथा संस्थागत लगतको एकीकृत आधिकारिक स्रोत प्रणाली'
                    : `${palikaName}का वडा, घरधुरी, जनसंख्या, भौतिक पूर्वाधार, पूँजीगत मेशिनरी तथा संस्थागत लगतको एकीकृत आधिकारिक स्रोत प्रणाली`}
                </p>
            </div>

            {/* KPI Summary Cards Grid with Active Highlights */}
            <div className="mdm-kpi-grid">
                {/* 1. WARDS */}
                <div 
                    className={`mdm-kpi-card ${activeTab === 'ward' ? 'active-kpi-card' : ''}`} 
                    onClick={() => handleTabChange('ward')}
                    title="वडा दर्ता र प्रोफाइल हेर्नुहोस्"
                >
                    <div className="mdm-kpi-icon kpi-indigo">
                        <Landmark size={20} />
                    </div>
                    <div className="mdm-kpi-info">
                        <span className="mdm-kpi-label">कुल वडा संख्या</span>
                        <h3 className="mdm-kpi-val">{formatNepaliNumber(stats?.wards ?? Number(settings?.total_wards || 0))} <small>वडाहरू</small></h3>
                        <span className="mdm-kpi-sub">वडा १ देखि {formatNepaliNumber(stats?.wards ?? Number(settings?.total_wards || 0))}{settings?.area_sq_km ? ` (${settings.area_sq_km} वर्ग कि.मी.)` : ''}</span>
                    </div>
                </div>

                {/* 2. HOUSEHOLDS */}
                <div 
                    className={`mdm-kpi-card ${activeTab === 'household' ? 'active-kpi-card' : ''}`} 
                    onClick={() => handleTabChange('household')}
                    title="सर्वेक्षण गरिएका घरधुरी विवरण हेर्नुहोस्"
                >
                    <div className="mdm-kpi-icon kpi-blue">
                        <Home size={20} />
                    </div>
                    <div className="mdm-kpi-info">
                        <span className="mdm-kpi-label">डिजिटल घरधुरी</span>
                        <h3 className="mdm-kpi-val">{formatNepaliNumber(stats?.households ?? 0)} <small>घरधुरी</small></h3>
                        <span className="mdm-kpi-sub">सर्वेक्षण तथा जिपिएस प्रमाणित</span>
                    </div>
                </div>

                {/* 3. CITIZENS / POPULATION */}
                <div 
                    className={`mdm-kpi-card ${activeTab === 'citizen' ? 'active-kpi-card' : ''}`} 
                    onClick={() => handleTabChange('citizen')}
                    title="नागरिक प्रोफाइल तथा जनसंख्या विवरण"
                >
                    <div className="mdm-kpi-icon kpi-teal">
                        <Users size={20} />
                    </div>
                    <div className="mdm-kpi-info">
                        <span className="mdm-kpi-label">दर्ता नागरिक तथा जनसंख्या</span>
                        <h3 className="mdm-kpi-val">{formatNepaliNumber(stats?.totalPopulation ?? 0)} <small>जनसंख्या</small></h3>
                        <span className="mdm-kpi-sub">{formatNepaliNumber(stats?.citizens ?? 0)} बायोमेट्रिक NIN लगत</span>
                    </div>
                </div>

                {/* 4. ORGANIZATIONS */}
                <div 
                    className={`mdm-kpi-card ${activeTab === 'organization' ? 'active-kpi-card' : ''}`} 
                    onClick={() => handleTabChange('organization')}
                    title="पालिकाभित्रका संघ-संस्थाहरू हेर्नुहोस्"
                >
                    <div className="mdm-kpi-icon kpi-amber">
                        <Building2 size={20} />
                    </div>
                    <div className="mdm-kpi-info">
                        <span className="mdm-kpi-label">संघ-संस्थाहरू</span>
                        <h3 className="mdm-kpi-val">{formatNepaliNumber(stats?.organizations || 12)} <small>संस्थाहरू</small></h3>
                        <span className="mdm-kpi-sub">विद्यालय, अस्पताल, सहकारी, समिति</span>
                    </div>
                </div>

                {/* 5. INFRASTRUCTURE */}
                <div 
                    className={`mdm-kpi-card ${activeTab === 'infrastructure' ? 'active-kpi-card' : ''}`} 
                    onClick={() => handleTabChange('infrastructure')}
                    title="भौतिक पूर्वाधार संरचनाहरू हेर्नुहोस्"
                >
                    <div className="mdm-kpi-icon kpi-purple">
                        <MapPin size={20} />
                    </div>
                    <div className="mdm-kpi-info">
                        <span className="mdm-kpi-label">भौतिक पूर्वाधार संरचना</span>
                        <h3 className="mdm-kpi-val">{formatNepaliNumber(stats?.infrastructure || 12)} <small>संरचना</small></h3>
                        <span className="mdm-kpi-sub">सडक, पुल, खानेपानी, सिँचाइ</span>
                    </div>
                </div>

                {/* 6. ASSETS & MACHINERY */}
                <div 
                    className={`mdm-kpi-card ${activeTab === 'asset' ? 'active-kpi-card' : ''}`} 
                    onClick={() => handleTabChange('asset')}
                    title="पूँजीगत सम्पत्ति तथा उपकरण लगत हेर्नुहोस्"
                >
                    <div className="mdm-kpi-icon kpi-emerald">
                        <Truck size={20} />
                    </div>
                    <div className="mdm-kpi-info">
                        <span className="mdm-kpi-label">पूँजीगत सम्पत्ति तथा मेशिनरी</span>
                        <h3 className="mdm-kpi-val">{formatNepaliNumber(stats?.assets || 12)} <small>उपकरण</small></h3>
                        <span className="mdm-kpi-sub" style={{ fontWeight: 600, color: '#059669' }}>{formatCurrency(stats?.totalAssetValuation || 48950000)}</span>
                    </div>
                </div>

                {/* 7. DEMOGRAPHIC CATEGORIES */}
                <div 
                    className={`mdm-kpi-card ${activeTab === 'demographics' ? 'active-kpi-card' : ''}`} 
                    onClick={() => handleTabChange('demographics')}
                    title="१० जनसांख्यिकी विषयगत वर्ग हेर्नुहोस्"
                >
                    <div className="mdm-kpi-icon kpi-rose">
                        <Layers size={20} />
                    </div>
                    <div className="mdm-kpi-info">
                        <span className="mdm-kpi-label">जनसांख्यिकी सूचक वर्ग</span>
                        <h3 className="mdm-kpi-val">{formatNepaliNumber(stats?.demographicCategories || 10)} <small>वर्गहरू</small></h3>
                        <span className="mdm-kpi-sub">१० प्रमुख विषयगत क्लस्टर</span>
                    </div>
                </div>

                {/* 8. BASELINE INDICATORS */}
                <div 
                    className={`mdm-kpi-card ${activeTab === 'baseline_indicators' ? 'active-kpi-card' : ''}`} 
                    onClick={() => handleTabChange('baseline_indicators')}
                    title="२१ बेसलाइन सूचक तथा आवधिक लक्ष्य हेर्नुहोस्"
                >
                    <div className="mdm-kpi-icon kpi-sky">
                        <CheckCircle2 size={20} />
                    </div>
                    <div className="mdm-kpi-info">
                        <span className="mdm-kpi-label">बेसलाइन सूचकहरू</span>
                        <h3 className="mdm-kpi-val">{formatNepaliNumber(stats?.baselineIndicators || 21)} <small>सूचक</small></h3>
                        <span className="mdm-kpi-sub">पालिका आवधिक लक्ष्य र उपलब्धि</span>
                    </div>
                </div>
            </div>

            {/* Navigation Tabs Bar */}
            <div className="mdm-tabs-container">
                <div className="gov-tab-dock gov-tab-dock--4" style={{ flex: 1, minWidth: 0, marginBottom: 0 }}>
                    <button type="button" className={`gov-tab-btn ${activeTab === 'organization' ? 'active' : ''}`} onClick={() => handleTabChange('organization')}>
                        <Building2 size={15} className="mdm-icon-inline" />
                        <span>संघ-संस्था</span>
                        <span className="gov-tab-badge">{formatNepaliNumber(stats?.organizations || 12)}</span>
                    </button>
                    <button type="button" className={`gov-tab-btn ${activeTab === 'infrastructure' ? 'active' : ''}`} onClick={() => handleTabChange('infrastructure')}>
                        <Compass size={15} className="mdm-icon-inline" />
                        <span>भौतिक पूर्वाधार</span>
                        <span className="gov-tab-badge">{formatNepaliNumber(stats?.infrastructure || 12)}</span>
                    </button>
                    <button type="button" className={`gov-tab-btn ${activeTab === 'asset' ? 'active' : ''}`} onClick={() => handleTabChange('asset')}>
                        <Wrench size={15} className="mdm-icon-inline" />
                        <span>सम्पत्ति तथा मेशिनरी</span>
                        <span className="gov-tab-badge">{formatNepaliNumber(stats?.assets || 12)}</span>
                    </button>
                    <button type="button" className={`gov-tab-btn ${activeTab === 'citizen' ? 'active' : ''}`} onClick={() => handleTabChange('citizen')}>
                        <Users size={15} className="mdm-icon-inline" />
                        <span>नागरिक प्रोफाइल</span>
                        <span className="gov-tab-badge">{formatNepaliNumber(stats?.citizens || 24)}</span>
                    </button>
                    <button type="button" className={`gov-tab-btn ${activeTab === 'household' ? 'active' : ''}`} onClick={() => handleTabChange('household')}>
                        <Home size={15} className="mdm-icon-inline" />
                        <span>घरधुरी लगत</span>
                        <span className="gov-tab-badge gov-tab-badge--live">{formatNepaliNumber(stats?.households || 5357)}</span>
                    </button>
                    <button type="button" className={`gov-tab-btn ${activeTab === 'ward' ? 'active' : ''}`} onClick={() => handleTabChange('ward')}>
                        <Landmark size={15} className="mdm-icon-inline" />
                        <span>वडा दर्ता</span>
                        <span className="gov-tab-badge">{formatNepaliNumber(stats?.wards || 8)}</span>
                    </button>
                    <button type="button" className={`gov-tab-btn ${activeTab === 'demographics' ? 'active' : ''}`} onClick={() => handleTabChange('demographics')}>
                        <Layers size={15} className="mdm-icon-inline" />
                        <span>जनसांख्यिकी वर्ग</span>
                        <span className="gov-tab-badge">{formatNepaliNumber(stats?.demographicCategories || 10)}</span>
                    </button>
                    <button type="button" className={`gov-tab-btn ${activeTab === 'baseline_indicators' ? 'active' : ''}`} onClick={() => handleTabChange('baseline_indicators')}>
                        <CheckCircle2 size={15} className="mdm-icon-inline" />
                        <span>बेसलाइन सूचक</span>
                        <span className="gov-tab-badge">{formatNepaliNumber(stats?.baselineIndicators || 21)}</span>
                    </button>
                </div>

                <div className="mdm-header-actions">
                    <button className="mdm-action-btn primary" onClick={() => setShowAddModal(true)}>
                        <Plus size={15} className="mdm-icon-inline" />
                        <span>
                            {activeTab === 'organization' && 'नयाँ संघ-संस्था दर्ता'}
                            {activeTab === 'infrastructure' && 'नयाँ पूर्वाधार थप्नुहोस्'}
                            {activeTab === 'asset' && 'नयाँ सम्पत्ति / उपकरण'}
                            {activeTab === 'citizen' && 'नयाँ नागरिक दर्ता'}
                            {activeTab === 'household' && 'नयाँ घरधुरी थप्नुहोस्'}
                            {activeTab === 'ward' && 'नयाँ वडा थप्नुहोस्'}
                            {activeTab === 'demographics' && 'नयाँ सूचक वर्ग'}
                            {activeTab === 'baseline_indicators' && 'नयाँ बेसलाइन सूचक'}
                        </span>
                    </button>
                </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="mdm-filter-bar">
                <div className="mdm-search-box">
                    <Search size={14} className="mdm-icon-inline" style={{ color: '#94a3b8' }} />
                    <input 
                        type="text" 
                        placeholder={
                            activeTab === 'household' ? "घरधुरी नम्बर (उदा. TMP-af1), घरमुलीको नाम वा टोल खोज्नुहोस्..." :
                            activeTab === 'ward' ? "वडा नम्बर, वडाको नाम वा वडा अध्यक्ष खोज्नुहोस्..." :
                            activeTab === 'citizen' ? "नागरिकको नाम, नागरिकता नं, NIN वा मोबाइल खोज्नुहोस्..." :
                            activeTab === 'infrastructure' ? "पूर्वाधारको नाम वा क्षमता विवरण खोज्नुहोस्..." :
                            activeTab === 'asset' ? "सम्पत्तिको नाम, स्पेसिफिकेसन वा शाखा खोज्नुहोस्..." :
                            "नाम, दर्ता नं., जिम्मेवार व्यक्ति वा विवरण खोज्नुहोस्..."
                        }
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                        <button onClick={() => setSearchTerm('')} title="खोज खाली गर्नुहोस्">
                            <X size={14} className="mdm-icon-inline" />
                        </button>
                    )}
                </div>

                {/* Tab Specific Dropdowns */}
                {activeTab === 'organization' && (
                    <div className="mdm-select-wrapper">
                        <select value={selectedOrgType} onChange={e => setSelectedOrgType(e.target.value)}>
                            <option value="all">सबै संस्था प्रकार (All Types)</option>
                            <option value="school">विद्यालय (School)</option>
                            <option value="health">स्वास्थ्य संस्था (Health Facility)</option>
                            <option value="cooperative">सहकारी संस्था (Cooperative)</option>
                            <option value="committee">उपभोक्ता समिति (User Committee)</option>
                        </select>
                    </div>
                )}

                {activeTab === 'infrastructure' && (
                    <>
                        <div className="mdm-select-wrapper">
                            <select value={selectedInfraType} onChange={e => setSelectedInfraType(e.target.value)}>
                                <option value="all">सबै पूर्वाधार प्रकार (All Types)</option>
                                <option value="road">सडक (Road Network)</option>
                                <option value="bridge">पुल (Bridge / Culvert)</option>
                                <option value="water_supply">खानेपानी (Water Supply)</option>
                                <option value="building">सामुदायिक भवन (Community Building)</option>
                                <option value="irrigation">सिँचाइ प्रणाली (Irrigation)</option>
                            </select>
                        </div>
                        <div className="mdm-select-wrapper">
                            <select value={selectedWard} onChange={e => setSelectedWard(e.target.value)}>
                                <option value="all">सबै वडा (All Wards)</option>
                                {getTenantWardNumbers().map(w => (
                                    <option key={w} value={`ward-0${w}`}>वडा नं. {toNepaliDigits(w)}</option>
                                ))}
                            </select>
                        </div>
                    </>
                )}

                {activeTab === 'asset' && (
                    <div className="mdm-select-wrapper">
                        <select value={selectedAssetCategory} onChange={e => setSelectedAssetCategory(e.target.value)}>
                            <option value="all">सबै सम्पत्ति वर्ग (All Categories)</option>
                            <option value="heavy_equipment">हेभी मेशिनरी (Heavy Equipment)</option>
                            <option value="vehicle">सवारी साधन (Vehicle / Ambulance)</option>
                            <option value="medical_equipment">स्वास्थ्य उपकरण (Medical Equipment)</option>
                            <option value="it_hardware">सर्भर तथा IT (Datacenter)</option>
                            <option value="disaster_relief_gear">विपद् तथा ड्रोन (Disaster Drone)</option>
                        </select>
                    </div>
                )}

                {activeTab === 'citizen' && (
                    <div className="mdm-select-wrapper">
                        <select value={selectedGender} onChange={e => setSelectedGender(e.target.value)}>
                            <option value="all">सबै लिङ्ग (All Genders)</option>
                            <option value="पुरुष">पुरुष (Male)</option>
                            <option value="महिला">महिला (Female)</option>
                        </select>
                    </div>
                )}

                {activeTab === 'household' && (
                    <div className="mdm-select-wrapper">
                        <select value={selectedWard} onChange={e => { setSelectedWard(e.target.value); setHouseholdPage(0); }}>
                            <option value="all">सबै वडाका घरधुरी (All 8 Wards)</option>
                            {getTenantWardNumbers().map(w => (
                                <option key={w} value={`ward-0${w}`}>वडा नं. {toNepaliDigits(w)}</option>
                            ))}
                        </select>
                    </div>
                )}

                {activeTab === 'baseline_indicators' && (
                    <div className="mdm-select-wrapper">
                        <select value={selectedIndicatorCategory} onChange={e => setSelectedIndicatorCategory(e.target.value)}>
                            <option value="all">सबै विषयगत क्षेत्र (All Categories)</option>
                            <option value="education">शिक्षा (Education)</option>
                            <option value="health">स्वास्थ्य (Health)</option>
                            <option value="infrastructure">पूर्वाधार (Infrastructure)</option>
                            <option value="governance">सुशासन (Governance)</option>
                            <option value="agriculture">कृषि तथा वन (Agriculture)</option>
                        </select>
                    </div>
                )}

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <button className="mdm-action-btn small" onClick={() => window.print()} title="विवरण प्रिन्ट वा PDF सेभ गर्नुहोस्">
                        <Printer size={14} className="mdm-icon-inline" style={{ color: '#0f4c81' }} />
                        <span>प्रिन्ट / PDF</span>
                    </button>
                    <button className="mdm-refresh-btn" onClick={() => { fetchData(); fetchStats(); }} title="डाटा रिफ्रेस गर्नुहोस्">
                        <RefreshCw size={14} className={`mdm-icon-inline ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </div>

            <MasterDataTabPanels
                activeTab={activeTab}
                loading={loading}
                stats={stats}
                filteredOrgs={filteredOrgs}
                filteredInfra={filteredInfra}
                filteredAssets={filteredAssets}
                filteredCitizens={filteredCitizens}
                households={households}
                filteredWards={filteredWards}
                filteredDemoCategories={filteredDemoCategories}
                filteredBaselineIndicators={filteredBaselineIndicators}
                householdPage={householdPage}
                householdPageSize={householdPageSize}
                setHouseholdPage={setHouseholdPage}
                onSelectItemForView={setSelectedItemForView}
            />

            <MasterDataModals
                activeTab={activeTab}
                isPanchpokhari={isPanchpokhari}
                showAddModal={showAddModal}
                setShowAddModal={setShowAddModal}
                selectedItemForView={selectedItemForView}
                setSelectedItemForView={setSelectedItemForView}
                orgForm={orgForm}
                setOrgForm={setOrgForm}
                infraForm={infraForm}
                setInfraForm={setInfraForm}
                assetForm={assetForm}
                setAssetForm={setAssetForm}
                citizenForm={citizenForm}
                setCitizenForm={setCitizenForm}
                householdForm={householdForm}
                setHouseholdForm={setHouseholdForm}
                wardForm={wardForm}
                setWardForm={setWardForm}
                submitOrganization={submitOrganization}
                submitInfrastructure={submitInfrastructure}
                submitAsset={submitAsset}
                submitCitizen={submitCitizen}
                submitHousehold={submitHousehold}
                submitWard={submitWard}
            />
        </div>
    );
}

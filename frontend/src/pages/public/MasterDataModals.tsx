import React, { useEffect } from 'react';
import { ExternalLink, Info, MapPin, Phone, X } from 'lucide-react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import {
    extractGeoCoordinates,
    formatCurrency,
    formatNepaliNumber,
    getAssetCategoryBadge,
    getInfraTypeBadge,
    getOrgTypeBadge,
    toNepaliDigits,
    type MDMTab,
} from './masterDataHelpers';

interface MasterDataModalsProps {
    activeTab: MDMTab;
    isPanchpokhari: boolean;
    showAddModal: boolean;
    setShowAddModal: (v: boolean) => void;
    selectedItemForView: any | null;
    setSelectedItemForView: (v: any | null) => void;
    orgForm: {
        org_type: string;
        name: string;
        registration_no: string;
        address_id: string;
        contact_person: string;
        phone: string;
        established_date_bs: string;
    };
    setOrgForm: React.Dispatch<React.SetStateAction<MasterDataModalsProps['orgForm']>>;
    infraForm: {
        infra_type: string;
        name: string;
        ward_id: string;
        length_or_capacity: string;
        built_year: string;
        status: string;
    };
    setInfraForm: React.Dispatch<React.SetStateAction<MasterDataModalsProps['infraForm']>>;
    assetForm: {
        asset_category: string;
        asset_name: string;
        specification: string;
        purchase_date: string;
        cost: number;
        condition: string;
        assigned_to: string;
    };
    setAssetForm: React.Dispatch<React.SetStateAction<MasterDataModalsProps['assetForm']>>;
    citizenForm: {
        first_name: string;
        last_name: string;
        full_name_en: string;
        dob_bs: string;
        gender: string;
        citizenship_no: string;
        national_id: string;
        mobile_no: string;
        relationship_to_head: string;
    };
    setCitizenForm: React.Dispatch<React.SetStateAction<MasterDataModalsProps['citizenForm']>>;
    householdForm: {
        household_number: string;
        ward_id: string;
        head_of_household_name: string;
        tole: string;
        contact_phone: string;
        water_source: string;
        sanitation_type: string;
    };
    setHouseholdForm: React.Dispatch<React.SetStateAction<MasterDataModalsProps['householdForm']>>;
    wardForm: {
        ward_number: string;
        ward_name_np: string;
        chairperson: string;
        phone: string;
        office_location: string;
        population: string;
        households: string;
        area_sq_km: string;
    };
    setWardForm: React.Dispatch<React.SetStateAction<MasterDataModalsProps['wardForm']>>;
    submitOrganization: (e: React.FormEvent) => void;
    submitInfrastructure: (e: React.FormEvent) => void;
    submitAsset: (e: React.FormEvent) => void;
    submitCitizen: (e: React.FormEvent) => void;
    submitHousehold: (e: React.FormEvent) => void;
    submitWard: (e: React.FormEvent) => void;
}

export const MasterDataModals: React.FC<MasterDataModalsProps> = ({
    activeTab,
    isPanchpokhari,
    showAddModal,
    setShowAddModal,
    selectedItemForView,
    setSelectedItemForView,
    orgForm,
    setOrgForm,
    infraForm,
    setInfraForm,
    assetForm,
    setAssetForm,
    citizenForm,
    setCitizenForm,
    householdForm,
    setHouseholdForm,
    wardForm,
    setWardForm,
    submitOrganization,
    submitInfrastructure,
    submitAsset,
    submitCitizen,
    submitHousehold,
    submitWard,
}) => {
    const anyModalOpen = showAddModal || Boolean(selectedItemForView);

    useEffect(() => {
        if (!anyModalOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (selectedItemForView) setSelectedItemForView(null);
                else if (showAddModal) setShowAddModal(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [anyModalOpen, selectedItemForView, showAddModal, setSelectedItemForView, setShowAddModal]);

    return (
        <>
            {/* CREATE MODAL */}
            {showAddModal && (
                <div className="mdm-modal-overlay" role="dialog" aria-modal="true">
                    <div className="mdm-modal-content">
                        <div className="mdm-modal-header">
                            <h2>
                                {activeTab === 'organization' && '🏛️ नयाँ संघ-संस्था दर्ता फारम'}
                                {activeTab === 'infrastructure' && '🌉 नयाँ भौतिक पूर्वाधार संरचना दर्ता'}
                                {activeTab === 'asset' && '🚜 नयाँ पूँजीगत सम्पत्ति तथा मेशिनरी दर्ता'}
                                {activeTab === 'citizen' && '👤 नयाँ नागरिक दर्ता फारम'}
                                {activeTab === 'household' && '🏠 नयाँ घरधुरी लगत फारम'}
                                {activeTab === 'ward' && '🏛️ नयाँ वडा दर्ता फारम'}
                                {activeTab === 'demographics' && '📊 नयाँ जनसांख्यिकी सूचक वर्ग'}
                                {activeTab === 'baseline_indicators' && '🎯 नयाँ बेसलाइन सूचक'}
                            </h2>
                            <button className="mdm-modal-close" aria-label="बन्द गर्नुहोस्" onClick={() => setShowAddModal(false)}>
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="mdm-modal-body">
                            {activeTab === 'organization' && (
                                <form onSubmit={submitOrganization}>
                                    <div className="mdm-form-grid">
                                        <div className="mdm-input-group">
                                            <label>संस्था प्रकार (Org Type)</label>
                                            <select value={orgForm.org_type} onChange={(e) => setOrgForm({ ...orgForm, org_type: e.target.value })}>
                                                <option value="school">विद्यालय (School)</option>
                                                <option value="health">स्वास्थ्य संस्था (Health Facility)</option>
                                                <option value="cooperative">सहकारी संस्था (Cooperative)</option>
                                                <option value="committee">उपभोक्ता समिति (User Committee)</option>
                                            </select>
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>संस्थाको पूरा नाम (Nepali Name)</label>
                                            <input type="text" required placeholder={isPanchpokhari ? 'उदा. श्री भोताङ देवी मा.वि.' : 'संस्था / कार्यालयको नाम'} value={orgForm.name} onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>दर्ता नम्बर (Registration No)</label>
                                            <input type="text" placeholder="उदा. PTRM-01/2080" value={orgForm.registration_no} onChange={(e) => setOrgForm({ ...orgForm, registration_no: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>सम्पर्क व्यक्ति (Contact Person)</label>
                                            <input type="text" placeholder="अध्यक्ष / प्रधानाध्यापकको नाम" value={orgForm.contact_person} onChange={(e) => setOrgForm({ ...orgForm, contact_person: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>सम्पर्क फोन (Phone Number)</label>
                                            <input type="text" placeholder="९८XXXXXXXX" value={orgForm.phone} onChange={(e) => setOrgForm({ ...orgForm, phone: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>स्थापना मिति वि.सं. (Established Date)</label>
                                            <input type="text" placeholder="२०७५/०१/१५" value={orgForm.established_date_bs} onChange={(e) => setOrgForm({ ...orgForm, established_date_bs: e.target.value })} />
                                        </div>
                                    </div>
                                    <button type="submit" className="mdm-submit-btn">दर्ता सुरक्षित गर्नुहोस्</button>
                                </form>
                            )}

                            {activeTab === 'infrastructure' && (
                                <form onSubmit={submitInfrastructure}>
                                    <div className="mdm-form-grid">
                                        <div className="mdm-input-group">
                                            <label>पूर्वाधार प्रकार (Infra Type)</label>
                                            <select value={infraForm.infra_type} onChange={(e) => setInfraForm({ ...infraForm, infra_type: e.target.value })}>
                                                <option value="road">सडक (Road Network)</option>
                                                <option value="bridge">पुल (Bridge / Culvert)</option>
                                                <option value="water_supply">खानेपानी आयोजना (Water Supply)</option>
                                                <option value="building">सार्वजनिक भवन (Community Building)</option>
                                                <option value="irrigation">सिँचाइ प्रणाली (Irrigation Canal)</option>
                                            </select>
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>पूर्वाधारको नाम (Project Name)</label>
                                            <input type="text" required placeholder="उदा. मेलम्ची-तिपेनी सडक" value={infraForm.name} onChange={(e) => setInfraForm({ ...infraForm, name: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>वडा (Ward)</label>
                                            <select value={infraForm.ward_id} onChange={(e) => setInfraForm({ ...infraForm, ward_id: e.target.value })}>
                                                {getTenantWardNumbers().map((w) => (
                                                    <option key={w} value={`ward-0${w}`}>वडा नं. {w}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>लम्बाइ वा क्षमता (Length / Capacity)</label>
                                            <input type="text" placeholder="उदा. १२.५ कि.मी. वा ३०० घरधुरी" value={infraForm.length_or_capacity} onChange={(e) => setInfraForm({ ...infraForm, length_or_capacity: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>निर्माण वर्ष (Built Year)</label>
                                            <input type="text" placeholder="२०७९" value={infraForm.built_year} onChange={(e) => setInfraForm({ ...infraForm, built_year: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>अवस्था (Status)</label>
                                            <select value={infraForm.status} onChange={(e) => setInfraForm({ ...infraForm, status: e.target.value })}>
                                                <option value="operational">सञ्चालनमा (Operational)</option>
                                                <option value="under_construction">निर्माणाधीन (Under Construction)</option>
                                                <option value="maintenance_needed">मर्मत आवश्यक (Maintenance Needed)</option>
                                            </select>
                                        </div>
                                    </div>
                                    <button type="submit" className="mdm-submit-btn">पूर्वाधार दर्ता गर्नुहोस्</button>
                                </form>
                            )}

                            {activeTab === 'asset' && (
                                <form onSubmit={submitAsset}>
                                    <div className="mdm-form-grid">
                                        <div className="mdm-input-group">
                                            <label>सम्पत्ति वर्ग (Asset Category)</label>
                                            <select value={assetForm.asset_category} onChange={(e) => setAssetForm({ ...assetForm, asset_category: e.target.value })}>
                                                <option value="heavy_equipment">हेभी मेशिनरी (Heavy Equipment)</option>
                                                <option value="vehicle">सवारी साधन / एम्बुलेन्स (Vehicle)</option>
                                                <option value="medical_equipment">स्वास्थ्य उपकरण (Medical Equipment)</option>
                                                <option value="it_hardware">सर्भर तथा IT हार्डवेयर (Datacenter)</option>
                                                <option value="disaster_relief_gear">विपद् उद्धार तथा ड्रोन (Disaster Drone)</option>
                                            </select>
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>सम्पत्तिको नाम (Asset / Machine Name)</label>
                                            <input type="text" required placeholder="उदा. JCB 3DX Backhoe Loader" value={assetForm.asset_name} onChange={(e) => setAssetForm({ ...assetForm, asset_name: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>खरिद / मूल्याङ्कन मूल्य (Cost in NPR)</label>
                                            <input type="number" required placeholder="उदा. 4800000" value={assetForm.cost} onChange={(e) => setAssetForm({ ...assetForm, cost: parseFloat(e.target.value) || 0 })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>जिम्मेवार शाखा (Assigned To)</label>
                                            <input type="text" placeholder="उदा. योजना तथा सडक पूर्वाधार शाखा" value={assetForm.assigned_to} onChange={(e) => setAssetForm({ ...assetForm, assigned_to: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group full-col">
                                            <label>विस्तृत स्पेसिफिकेसन (Specification Details)</label>
                                            <input type="text" placeholder="इन्जिन, क्षमता, मोडल नं, दर्ता नं." value={assetForm.specification} onChange={(e) => setAssetForm({ ...assetForm, specification: e.target.value })} />
                                        </div>
                                    </div>
                                    <button type="submit" className="mdm-submit-btn">सम्पत्ति सुरक्षित गर्नुहोस्</button>
                                </form>
                            )}

                            {activeTab === 'citizen' && (
                                <form onSubmit={submitCitizen}>
                                    <div className="mdm-form-grid">
                                        <div className="mdm-input-group">
                                            <label>पहिलो नाम (First Name)</label>
                                            <input type="text" required placeholder="राम" value={citizenForm.first_name} onChange={(e) => setCitizenForm({ ...citizenForm, first_name: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>थर (Last Name)</label>
                                            <input type="text" required placeholder="श्रेष्ठ" value={citizenForm.last_name} onChange={(e) => setCitizenForm({ ...citizenForm, last_name: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>अंग्रेजी नाम (Full Name EN)</label>
                                            <input type="text" placeholder="Ram Shrestha" value={citizenForm.full_name_en} onChange={(e) => setCitizenForm({ ...citizenForm, full_name_en: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>लिङ्ग (Gender)</label>
                                            <select value={citizenForm.gender} onChange={(e) => setCitizenForm({ ...citizenForm, gender: e.target.value })}>
                                                <option value="पुरुष">पुरुष (Male)</option>
                                                <option value="महिला">महिला (Female)</option>
                                                <option value="अन्य">अन्य (Other)</option>
                                            </select>
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>नागरिकता नम्बर</label>
                                            <input type="text" placeholder="२७-०१-७५-XXXXX" value={citizenForm.citizenship_no} onChange={(e) => setCitizenForm({ ...citizenForm, citizenship_no: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>राष्ट्रिय परिचयपत्र (NIN)</label>
                                            <input type="text" placeholder="NID-2081-XXXX" value={citizenForm.national_id} onChange={(e) => setCitizenForm({ ...citizenForm, national_id: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>सम्पर्क मोबाइल</label>
                                            <input type="text" placeholder="९८XXXXXXXX" value={citizenForm.mobile_no} onChange={(e) => setCitizenForm({ ...citizenForm, mobile_no: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>घरमुलीसँगको नाता</label>
                                            <input type="text" placeholder="घरमुली / श्रीमती / छोरा" value={citizenForm.relationship_to_head} onChange={(e) => setCitizenForm({ ...citizenForm, relationship_to_head: e.target.value })} />
                                        </div>
                                    </div>
                                    <button type="submit" className="mdm-submit-btn">नागरिक दर्ता गर्नुहोस्</button>
                                </form>
                            )}

                            {activeTab === 'household' && (
                                <form onSubmit={submitHousehold}>
                                    <div className="mdm-form-grid">
                                        <div className="mdm-input-group">
                                            <label>घरधुरी नम्बर (Household Matrix No)</label>
                                            <input type="text" required placeholder="TMP-018" value={householdForm.household_number} onChange={(e) => setHouseholdForm({ ...householdForm, household_number: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>वडा छनोट</label>
                                            <select value={householdForm.ward_id} onChange={(e) => setHouseholdForm({ ...householdForm, ward_id: e.target.value })}>
                                                {getTenantWardNumbers().map((w) => (
                                                    <option key={w} value={`ward-0${w}`}>वडा नं. {w}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>घरमुलीको नाम (Head of Household)</label>
                                            <input type="text" required placeholder="उदा. सोम बहादुर तामाङ" value={householdForm.head_of_household_name} onChange={(e) => setHouseholdForm({ ...householdForm, head_of_household_name: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>टोलको नाम (Tole Name)</label>
                                            <input type="text" placeholder="उदा. काउले" value={householdForm.tole} onChange={(e) => setHouseholdForm({ ...householdForm, tole: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>सम्पर्क फोन</label>
                                            <input type="text" placeholder="९८XXXXXXXX" value={householdForm.contact_phone} onChange={(e) => setHouseholdForm({ ...householdForm, contact_phone: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>खानेपानीको मुख्य स्रोत</label>
                                            <select value={householdForm.water_source} onChange={(e) => setHouseholdForm({ ...householdForm, water_source: e.target.value })}>
                                                <option value="धारा (Tap)">धारा (Tap)</option>
                                                <option value="कुवा (Well)">कुवा (Well)</option>
                                                <option value="मुलको पानी (Spring)">मुलको पानी (Spring)</option>
                                            </select>
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>शौचालय सुविधा</label>
                                            <select value={householdForm.sanitation_type} onChange={(e) => setHouseholdForm({ ...householdForm, sanitation_type: e.target.value })}>
                                                <option value="पक्की चर्पी">पक्की चर्पी (Flush Toilet)</option>
                                                <option value="साधारण खाल्डे">साधारण खाल्डे (Pit Latrine)</option>
                                            </select>
                                        </div>
                                    </div>
                                    <button type="submit" className="mdm-submit-btn">घरधुरी दर्ता गर्नुहोस्</button>
                                </form>
                            )}

                            {activeTab === 'ward' && (
                                <form onSubmit={submitWard}>
                                    <div className="mdm-form-grid">
                                        <div className="mdm-input-group">
                                            <label>वडा नम्बर (Ward Number)</label>
                                            <input type="number" required placeholder="e.g. 9" value={wardForm.ward_number} onChange={(e) => setWardForm({ ...wardForm, ward_number: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>वडाको नाम (Nepali Name)</label>
                                            <input type="text" required placeholder="उदा. बाँसखर्क" value={wardForm.ward_name_np} onChange={(e) => setWardForm({ ...wardForm, ward_name_np: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>वडा अध्यक्षको नाम</label>
                                            <input type="text" placeholder="उदा. बाबुलाल तामाङ" value={wardForm.chairperson} onChange={(e) => setWardForm({ ...wardForm, chairperson: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>सम्पर्क नम्बर</label>
                                            <input type="text" placeholder="९८५११९९००१" value={wardForm.phone} onChange={(e) => setWardForm({ ...wardForm, phone: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>कार्यालय स्थान / केन्द्र</label>
                                            <input type="text" placeholder="उदा. बाँसखर्क बजार" value={wardForm.office_location} onChange={(e) => setWardForm({ ...wardForm, office_location: e.target.value })} />
                                        </div>
                                        <div className="mdm-input-group">
                                            <label>जनसंख्या (२०७८)</label>
                                            <input type="number" placeholder="2450" value={wardForm.population} onChange={(e) => setWardForm({ ...wardForm, population: e.target.value })} />
                                        </div>
                                    </div>
                                    <button type="submit" className="mdm-submit-btn">वडा दर्ता गर्नुहोस्</button>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* DETAIL VIEW MODAL */}
            {selectedItemForView && (
                <div className="mdm-modal-overlay" role="dialog" aria-modal="true">
                    <div className="mdm-modal-content">
                        <div className="mdm-modal-header">
                            <h2>
                                <Info size={18} className="mdm-icon-inline" style={{ color: '#0284c7' }} />
                                <span>
                                    {selectedItemForView.name ||
                                        selectedItemForView.asset_name ||
                                        selectedItemForView.ward_name_np ||
                                        selectedItemForView.household_number ||
                                        selectedItemForView.first_name ||
                                        'विस्तृत विवरण'}
                                </span>
                            </h2>
                            <button className="mdm-modal-close" aria-label="बन्द गर्नुहोस्" onClick={() => setSelectedItemForView(null)}>
                                <X size={18} className="mdm-icon-inline" />
                            </button>
                        </div>
                        <div className="mdm-modal-body">
                            <div className="mdm-detail-grid">
                                <div className="mdm-detail-item">
                                    <span className="label">प्रणाली युनिक ID</span>
                                    <span className="value"><span className="mdm-code-badge">{selectedItemForView.id}</span></span>
                                </div>

                                {selectedItemForView.ward_number && (
                                    <div className="mdm-detail-item">
                                        <span className="label">वडा नम्बर</span>
                                        <span className="value"><span className="mdm-ward-num-pill">वडा {toNepaliDigits(selectedItemForView.ward_number)}</span></span>
                                    </div>
                                )}

                                {selectedItemForView.org_type && (
                                    <div className="mdm-detail-item">
                                        <span className="label">संस्था प्रकार</span>
                                        <span className="value">{getOrgTypeBadge(selectedItemForView.org_type)}</span>
                                    </div>
                                )}

                                {selectedItemForView.infra_type && (
                                    <div className="mdm-detail-item">
                                        <span className="label">पूर्वाधार प्रकार</span>
                                        <span className="value">{getInfraTypeBadge(selectedItemForView.infra_type)}</span>
                                    </div>
                                )}

                                {selectedItemForView.asset_category && (
                                    <div className="mdm-detail-item">
                                        <span className="label">सम्पत्ति वर्ग</span>
                                        <span className="value">{getAssetCategoryBadge(selectedItemForView.asset_category)}</span>
                                    </div>
                                )}

                                {selectedItemForView.chairperson && (
                                    <div className="mdm-detail-item">
                                        <span className="label">वडा अध्यक्ष</span>
                                        <span className="value font-semibold text-slate-800">{selectedItemForView.chairperson}</span>
                                    </div>
                                )}

                                {selectedItemForView.head_of_household_name && (
                                    <div className="mdm-detail-item">
                                        <span className="label">घरधुरी प्रमुख (घरमुली)</span>
                                        <span className="value font-semibold text-slate-800">{selectedItemForView.head_of_household_name}</span>
                                    </div>
                                )}

                                {selectedItemForView.tole && (
                                    <div className="mdm-detail-item">
                                        <span className="label">टोल / बस्ती</span>
                                        <span className="value text-slate-700">{selectedItemForView.tole}</span>
                                    </div>
                                )}

                                {selectedItemForView.water_source && (
                                    <div className="mdm-detail-item">
                                        <span className="label">खानेपानीको स्रोत</span>
                                        <span className="value text-slate-700">🚰 {selectedItemForView.water_source}</span>
                                    </div>
                                )}

                                {selectedItemForView.sanitation_type && (
                                    <div className="mdm-detail-item">
                                        <span className="label">शौचालय सुविधा</span>
                                        <span className="value text-slate-700">🚽 {selectedItemForView.sanitation_type}</span>
                                    </div>
                                )}

                                {selectedItemForView.cost !== undefined && (
                                    <div className="mdm-detail-item">
                                        <span className="label">मूल्याङ्कन / लागत</span>
                                        <span className="value font-bold text-emerald-700">{formatCurrency(selectedItemForView.cost)}</span>
                                    </div>
                                )}

                                {selectedItemForView.population !== undefined && (
                                    <div className="mdm-detail-item">
                                        <span className="label">जनसंख्या (२०७८ जनगणना)</span>
                                        <span className="value font-bold text-emerald-700">{formatNepaliNumber(selectedItemForView.population)} जना</span>
                                    </div>
                                )}

                                {selectedItemForView.households !== undefined && (
                                    <div className="mdm-detail-item">
                                        <span className="label">घरधुरी संख्या</span>
                                        <span className="value font-semibold text-blue-700">{formatNepaliNumber(selectedItemForView.households)} घरधुरी</span>
                                    </div>
                                )}

                                {selectedItemForView.area_sq_km !== undefined && (
                                    <div className="mdm-detail-item">
                                        <span className="label">क्षेत्रफल</span>
                                        <span className="value font-mono">{toNepaliDigits(typeof selectedItemForView.area_sq_km === 'number' ? selectedItemForView.area_sq_km.toFixed(2) : selectedItemForView.area_sq_km)} वर्ग कि.मी.</span>
                                    </div>
                                )}

                                {selectedItemForView.length_or_capacity && (
                                    <div className="mdm-detail-item">
                                        <span className="label">लम्बाइ वा क्षमता</span>
                                        <span className="value font-semibold">{toNepaliDigits(selectedItemForView.length_or_capacity)}</span>
                                    </div>
                                )}

                                {selectedItemForView.contact_person && (
                                    <div className="mdm-detail-item">
                                        <span className="label">सम्पर्क व्यक्ति</span>
                                        <span className="value">{selectedItemForView.contact_person}</span>
                                    </div>
                                )}

                                {(selectedItemForView.phone || selectedItemForView.contact_phone || selectedItemForView.contact_number || selectedItemForView.mobile_no) && (
                                    <div className="mdm-detail-item">
                                        <span className="label">सम्पर्क नम्बर</span>
                                        <div>
                                            <a
                                                href={`tel:${selectedItemForView.phone || selectedItemForView.contact_phone || selectedItemForView.contact_number || selectedItemForView.mobile_no}`}
                                                className="mdm-phone-pill"
                                                title="सम्पर्क फोन डायल गर्नुहोस्"
                                            >
                                                <Phone size={12} className="mdm-icon-inline" />
                                                <span>{toNepaliDigits(selectedItemForView.phone || selectedItemForView.contact_phone || selectedItemForView.contact_number || selectedItemForView.mobile_no)}</span>
                                            </a>
                                        </div>
                                    </div>
                                )}

                                {selectedItemForView.assigned_to && (
                                    <div className="mdm-detail-item">
                                        <span className="label">जिम्मेवार निकाय / शाखा</span>
                                        <span className="value">{selectedItemForView.assigned_to}</span>
                                    </div>
                                )}

                                {selectedItemForView.specification && (
                                    <div className="mdm-detail-item full-col">
                                        <span className="label">प्राविधिक स्पेसिफिकेसन</span>
                                        <div className="value" style={{ background: '#f8fafc', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.84rem' }}>{selectedItemForView.specification}</div>
                                    </div>
                                )}

                                {(() => {
                                    const modalPoint = extractGeoCoordinates(selectedItemForView.geometry_geojson);
                                    const modalMapsUrl =
                                        selectedItemForView.mapsUrl ||
                                        (modalPoint
                                            ? `https://www.google.com/maps?q=${modalPoint[0]},${modalPoint[1]}`
                                            : selectedItemForView.gps_lat && selectedItemForView.gps_lon
                                              ? `https://www.google.com/maps?q=${selectedItemForView.gps_lat},${selectedItemForView.gps_lon}`
                                              : null);
                                    if (!modalMapsUrl) return null;
                                    return (
                                        <div className="mdm-detail-item full-col">
                                            <span className="label">भौतिक नक्सा लोकेसन</span>
                                            <a
                                                href={modalMapsUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="mdm-map-link"
                                                style={{ display: 'inline-flex', padding: '0.4rem 0.85rem', fontSize: '0.82rem', marginTop: '0.25rem' }}
                                            >
                                                <MapPin size={14} className="mdm-icon-inline" />
                                                <span>गुगल नक्सा (Google Maps) मा प्रत्यक्ष हेर्नुहोस्</span>
                                                <ExternalLink size={12} className="mdm-icon-inline" />
                                            </a>
                                        </div>
                                    );
                                })()}

                                {selectedItemForView.geometry_geojson && (
                                    <div className="mdm-detail-item full-col">
                                        <span className="label">GeoJSON GIS Geometry</span>
                                        <pre className="value bg-slate-900 text-emerald-400 p-3 rounded text-xs font-mono overflow-auto max-h-40">
                                            {JSON.stringify(selectedItemForView.geometry_geojson, null, 2)}
                                        </pre>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

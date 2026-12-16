import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { tenantApi } from '../../../api/tenant';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';
import { NEPAL_ADMIN_STRUCTURE } from '../../../utils/nepalAdministrativeData';
import { type Tenant } from '../superAdminTypes';

interface SuperAdminMunicipalitiesTabProps {
  tenants: Tenant[];
  setTenants: React.Dispatch<React.SetStateAction<Tenant[]>>;
  showToast: (msg: string) => void;
}

export const SuperAdminMunicipalitiesTab: React.FC<SuperAdminMunicipalitiesTabProps> = ({
  tenants,
  setTenants,
  showToast,
}) => {
  // New Tenant Form State
  const [newTenant, setNewTenant] = useState({
    nameNp: '',
    nameEn: '',
    subdomain: '',
    province: 'बागमती प्रदेश',
    district: '',
    adminEmail: '',
  });
  const [masterCatalog, setMasterCatalog] = useState<any[]>([]);
  const [selectedMasterInfo, setSelectedMasterInfo] = useState<any | null>(null);


  useEffect(() => {
    const fetchMaster = async () => {
      try {
        const res = await axios.get('/api/v1/tenants/master');
        if (Array.isArray(res.data)) {
          setMasterCatalog(res.data);
        }
      } catch (err) {}
    };
    fetchMaster();

  }, []);

  // Tenant handlers
  const handleAddTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenant.nameNp || !newTenant.subdomain) {
      showToast('कृपया पालिकाको नाम र सबडोमेन अनिवार्य भर्नुहोस्');
      return;
    }
    const tenantPayload = {
      nameNp: newTenant.nameNp,
      nameEn: newTenant.nameEn || newTenant.subdomain,
      subdomain: newTenant.subdomain.toLowerCase().trim(),
      province: newTenant.province,
      district: newTenant.district,
      adminEmail: newTenant.adminEmail || `admin@${newTenant.subdomain.toLowerCase().trim()}.local`,
      status: 'active',
    };

    try {
      const response: any = await tenantApi.registerTenant(tenantPayload);
      const tenantData = response?.data || (response?.id ? response : null);
      if (response?.success || tenantData) {
        const tenantObj: Tenant = {
          id: tenantData?.id || String(Date.now()),
          nameNp: tenantData?.nameNp || tenantData?.name_np || tenantPayload.nameNp,
          nameEn: tenantData?.nameEn || tenantData?.name_en || tenantPayload.nameEn,
          subdomain: tenantData?.subdomain || tenantPayload.subdomain,
          province: tenantData?.province || tenantPayload.province,
          district: tenantData?.district || tenantPayload.district,
          adminEmail: tenantData?.adminEmail || tenantData?.admin_email || tenantPayload.adminEmail,
          status: 'active',
        };
        const updatedTenants = [tenantObj, ...tenants.filter(t => t.id !== tenantObj.id && t.subdomain !== tenantObj.subdomain)];
        setTenants(updatedTenants);
        localStorage.setItem('p5_tenants_list', JSON.stringify(updatedTenants));
        setNewTenant({ nameNp: '', nameEn: '', subdomain: '', province: 'बागमती प्रदेश', district: '', adminEmail: '' });
        setSelectedMasterInfo(null);
        showToast(response?.message || `पालिका ${tenantPayload.nameNp} र यसको डिजिटल प्रोफाइल सफलतापूर्वक दर्ता भयो!`);
      } else {
        showToast(response?.message || 'पालिका दर्ता गर्न सकिएन');
      }
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      const detailStr = typeof detail === 'string' ? detail : (Array.isArray(detail) ? detail.map((d: any) => d.msg || JSON.stringify(d)).join(', ') : '');
      showToast(detailStr || err.response?.data?.message || err.message || 'सर्भरमा समस्या आयो, दर्ता हुन सकेन');
    }
  };



  return (
    <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 380px) 1fr', gap: '1.5rem' }}>
                {/* Form */}
                <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '1.5rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
                    नयाँ पालिका दर्ता गर्नुहोस्
                  </h4>
                  <form onSubmit={handleAddTenant} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        प्रदेश (Province) *
                      </label>
                      <select
                        value={newTenant.province}
                        onChange={(e) => {
                          setSelectedMasterInfo(null);
                          setNewTenant({ ...newTenant, province: e.target.value, district: '', nameNp: '', nameEn: '', subdomain: '', adminEmail: '' });
                        }}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                      >
                        <option value="">प्रदेश छान्नुहोस्</option>
                        {NEPAL_ADMIN_STRUCTURE.map((p) => (
                          <option key={p.name} value={p.name}>{p.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        जिल्ला (District) *
                      </label>
                      <select
                        required
                        value={newTenant.district}
                        onChange={(e) => {
                          setSelectedMasterInfo(null);
                          setNewTenant({ ...newTenant, district: e.target.value, nameNp: '', nameEn: '', subdomain: '', adminEmail: '' });
                        }}
                        disabled={!newTenant.province}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', backgroundColor: !newTenant.province ? '#f1f5f9' : '#ffffff' }}
                      >
                        <option value="">जिल्ला छान्नुहोस्</option>
                        {newTenant.province && NEPAL_ADMIN_STRUCTURE.find(p => p.name === newTenant.province)?.districts.map(d => (
                          <option key={d.name} value={d.name}>{d.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        स्थानीय तहको नाम (नेपालीमा) *
                      </label>
                      <select
                        required
                        value={newTenant.nameNp}
                        onChange={async (e) => {
                          const palikaName = e.target.value;
                          if (!palikaName) {
                            setSelectedMasterInfo(null);
                            setNewTenant({ ...newTenant, nameNp: '', nameEn: '', subdomain: '', adminEmail: '' });
                            return;
                          }
                          let resolved: any = null;
                          const stripType = (s: string) =>
                            s.replace(/उपमहानगरपालिका|महानगरपालिका|नगरपालिका|गाउँपालिका/g, '').trim();
                          const cleanPal = stripType(palikaName);
                          if (masterCatalog.length > 0) {
                            resolved = masterCatalog.find(
                              (m) =>
                                stripType(m.nameNp || '') === cleanPal &&
                                (!newTenant.district || (m.district || '').includes(newTenant.district) || newTenant.district.includes(m.district || ''))
                            );
                          }
                          if (!resolved) {
                            try {
                              const lres = await axios.get('/api/v1/tenants/lookup', {
                                params: { name: palikaName, district: newTenant.district },
                              });
                              if (lres.data?.found && lres.data?.palika) {
                                resolved = lres.data.palika;
                              }
                            } catch {}
                          }

                          if (resolved) {
                            const slug = resolved.officialSlug || resolved.slug;
                            setSelectedMasterInfo(resolved);
                            setNewTenant({
                              ...newTenant,
                              nameNp: resolved.nameNp || palikaName,
                              nameEn: resolved.nameEn || slug,
                              subdomain: slug,
                              adminEmail: `admin@${resolved.officialDomain || `${slug}mun.gov.np`}`,
                            });
                            return;
                          }

                          setSelectedMasterInfo(null);
                          const devToEn: Record<string, string> = {
                            'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
                            'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'yn',
                            'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
                            'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
                            'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
                            'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'w', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
                            'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri',
                            'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'n', 'ँ': 'n', '्': '',
                            'अ': 'a', 'आ': 'a', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au'
                          };
                          let autoSub = '';
                          for (const char of cleanPal) {
                            if (devToEn[char]) autoSub += devToEn[char];
                            else if (/[a-z0-9]/i.test(char)) autoSub += char.toLowerCase();
                          }
                          autoSub = autoSub.replace(/[^a-z0-9]/g, '');

                          setNewTenant({
                            ...newTenant,
                            nameNp: palikaName,
                            subdomain: autoSub || newTenant.subdomain,
                            adminEmail: autoSub ? `admin@${autoSub}mun.gov.np` : newTenant.adminEmail
                          });
                        }}
                        disabled={!newTenant.district}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', backgroundColor: !newTenant.district ? '#f1f5f9' : '#ffffff' }}
                      >
                        <option value="">स्थानीय तह छान्नुहोस्</option>
                        {newTenant.nameNp &&
                          !(NEPAL_ADMIN_STRUCTURE.find(p => p.name === newTenant.province)?.districts.find(d => d.name === newTenant.district)?.palikas || []).some(p => p.name === newTenant.nameNp) && (
                            <option value={newTenant.nameNp}>{newTenant.nameNp}</option>
                          )}
                        {newTenant.province && newTenant.district && NEPAL_ADMIN_STRUCTURE.find(p => p.name === newTenant.province)?.districts.find(d => d.name === newTenant.district)?.palikas.map(palika => (
                          <option key={palika.name} value={palika.name}>{palika.name}</option>
                        ))}
                      </select>
                      {selectedMasterInfo && (
                        <div style={{ marginTop: '6px', padding: '8px 10px', borderRadius: '8px', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', fontSize: '0.75rem', color: '#065f46' }}>
                          <strong>स्वचालित मास्टर विवरण:</strong> {selectedMasterInfo.nameNp} ({selectedMasterInfo.type}) • {toNepaliDigits(selectedMasterInfo.wardCount)} वडा • {toNepaliDigits(selectedMasterInfo.areaSqKm)} कि.मि.²
                        </div>
                      )}
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        सबडोमेन कोड (Subdomain) *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="उदा. melamchi"
                        value={newTenant.subdomain}
                        onChange={(e) => setNewTenant({ ...newTenant, subdomain: e.target.value })}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        प्रशासक इमेल (Admin Email)
                      </label>
                      <input
                        type="email"
                        placeholder="admin@palikamun.gov.np"
                        value={newTenant.adminEmail}
                        onChange={(e) => setNewTenant({ ...newTenant, adminEmail: e.target.value })}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                      />
                    </div>

                    <button
                      type="submit"
                      style={{
                        padding: '10px',
                        borderRadius: '8px',
                        backgroundColor: '#2563eb',
                        color: '#ffffff',
                        border: 'none',
                        fontWeight: 700,
                        cursor: 'pointer',
                        marginTop: '4px',
                      }}
                    >
                      पालिका थप्नुहोस्
                    </button>
                  </form>
                </div>

                {/* List */}
                <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '1.5rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
                    मल्टि-टेनेन्ट पालिकाहरूको सूची
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {tenants.map((t) => (
                      <div
                        key={t.id}
                        style={{
                          padding: '12px 16px',
                          borderRadius: '12px',
                          border: '1px solid #e2e8f0',
                          backgroundColor: '#f8fafc',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '12px',
                          flexWrap: 'wrap'
                        }}
                      >
                        <div style={{ flex: 1, minWidth: '220px' }}>
                          <strong style={{ fontSize: '0.95rem', color: '#0f172a', display: 'block' }}>
                            {t.nameNp || (t as any).name_np || t.subdomain}
                          </strong>
                          <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                            {t.province || 'बागमती प्रदेश'} {t.district ? `• ${t.district}` : ''} • सबडोमेन: <code style={{ backgroundColor: '#e2e8f0', padding: '2px 5px', borderRadius: '4px' }}>{t.subdomain}</code>
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              localStorage.setItem('tenant_id', t.subdomain);
                              window.dispatchEvent(new Event('palika-settings-updated'));
                              window.open(`/profile?tenant=${encodeURIComponent(t.subdomain)}`, '_blank');
                            }}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '8px',
                              backgroundColor: '#eff6ff',
                              color: '#2563eb',
                              border: '1px solid #bfdbfe',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                            title="यस पालिकाको डिजिटल प्रोफाइल हेर्नुहोस्"
                          >
                            प्रोफाइल
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              localStorage.setItem('tenant_id', t.subdomain);
                              window.dispatchEvent(new Event('palika-settings-updated'));
                              window.location.href = `/app?tenant=${encodeURIComponent(t.subdomain)}`;
                            }}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '8px',
                              backgroundColor: '#2563eb',
                              color: '#ffffff',
                              border: 'none',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                            title="यस पालिकाको Admin कन्सोलमा स्विच गर्नुहोस्"
                          >
                            स्विच
                          </button>
                          <span
                            style={{
                              padding: '3px 10px',
                              borderRadius: '9999px',
                              backgroundColor: t.status === 'active' ? '#ecfdf5' : '#fef2f2',
                              color: t.status === 'active' ? '#059669' : '#dc2626',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                            }}
                          >
                            {t.status === 'active' ? 'Active' : 'Disabled'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
    </>
  );
};

export default SuperAdminMunicipalitiesTab;

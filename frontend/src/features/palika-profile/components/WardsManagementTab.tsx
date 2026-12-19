import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { municipalityApi } from '../../../api/municipality';
import { WardSocioEconomicProfilePanel } from './WardSocioEconomicProfilePanel';
import { representativesApi, Representative } from '../../../api/representatives';
import { WardProfile } from '../../../types/profile';
import { useTenant } from '../../../context/TenantContext';
import { isPanchpokhariTenant } from '../../../api/client';
import {
  Building2,
  Phone,
  MapPin,
  Users,
  Home,
  BookOpen,
  Edit2,
  Plus,
  Search,
  CheckCircle2,
  Layers,
  Map,
  X,
  Compass,
  FileText,
  ExternalLink,
  ShieldCheck,
  Mail
} from 'lucide-react';

const DEFAULT_WARDS = [
  {
    wardNo: 1,
    name: 'बाँसखर्क (Baskharka)',
    chairperson: 'आलोक स्याङ्वो',
    secretary: 'प्रदीप तामाङ',
    phone: '९७४९३२६६०१',
    email: 'panchpokharimun1@gmail.com',
    officeLocation: 'बाँसखर्क बजार',
    households: 589,
    malePopulation: 1063,
    femalePopulation: 1029,
    totalPopulation: 2092,
    areaSqKm: 24.12,
    literacyRate: 71.5,
    mainSettlement: 'बाँसखर्क, सिङ्गाचे, डाँडाटोल, भन्ज्याङ',
    healthFacilities: '१ स्वास्थ्य चौकी',
    schools: '५ सामुदायिक विद्यालय'
  },
  {
    wardNo: 2,
    name: 'बरुवा (Baruwa)',
    chairperson: 'बाबुलाल स्याङवो',
    secretary: 'सङ्गीता घिसिङ',
    phone: '९७४९३२६६०२',
    email: 'panchpokharimun2@gmail.com',
    officeLocation: 'बरुवा देउराली',
    households: 478,
    malePopulation: 904,
    femalePopulation: 792,
    totalPopulation: 1696,
    areaSqKm: 34.50,
    literacyRate: 69.2,
    mainSettlement: 'बरुवा, तेम्बाथाङ, याङ्ग्री',
    healthFacilities: '१ स्वास्थ्य चौकी',
    schools: '४ सामुदायिक विद्यालय'
  },
  {
    wardNo: 3,
    name: 'भोताङ (Bhotang)',
    chairperson: 'नारायण भट्टराई',
    secretary: 'रमेश तामाङ',
    phone: '९८६४१६५३६६',
    email: 'ward3@panchpokhari.gov.np',
    officeLocation: 'भोताङ मानेडाँडा',
    households: 846,
    malePopulation: 1561,
    femalePopulation: 1442,
    totalPopulation: 3003,
    areaSqKm: 28.30,
    literacyRate: 74.0,
    mainSettlement: 'भोताङ, छिम्ती, नोथाङ, पोखरीटोल',
    healthFacilities: '१ स्वास्थ्य चौकी, १ आधारभूत अस्पताल',
    schools: '५ सामुदायिक विद्यालय'
  },
  {
    wardNo: 4,
    name: 'थाङपालकोट (Thangpalkot)',
    chairperson: 'कुल बाहादुर बस्नेत',
    secretary: 'सुमित्रा श्रेष्ठ',
    phone: '९७४९३२६६०४',
    email: 'panchpokharimun4@gmail.com',
    officeLocation: 'थाङपालकोट गढी',
    households: 757,
    malePopulation: 1372,
    femalePopulation: 1315,
    totalPopulation: 2687,
    areaSqKm: 38.60,
    literacyRate: 72.8,
    mainSettlement: 'थाङपालकोट, मानेखर्क, गढीटोल',
    healthFacilities: '१ स्वास्थ्य चौकी',
    schools: '४ सामुदायिक विद्यालय'
  },
  {
    wardNo: 5,
    name: 'गुन्सा (Gunsa)',
    chairperson: 'काले गोले',
    secretary: 'दिपक तिमल्सिना',
    phone: '९७४९३२६६०५',
    email: 'panchpokharimun5@gmail.com',
    officeLocation: 'गुन्सा डाँडा',
    households: 644,
    malePopulation: 1162,
    femalePopulation: 1126,
    totalPopulation: 2288,
    areaSqKm: 26.80,
    literacyRate: 75.4,
    mainSettlement: 'गुन्सा, काउले, डाँडागाउँ, सिम्ले',
    healthFacilities: '१ स्वास्थ्य चौकी',
    schools: '४ सामुदायिक विद्यालय'
  },
  {
    wardNo: 6,
    name: 'थाङपालधाप (Thangpaldhap)',
    chairperson: 'नारायण भट्टराई',
    secretary: 'सरिता खड्का',
    phone: '९८६४१६५३६६',
    email: 'panchpokharimun6@gmail.com',
    officeLocation: 'थाङपालधाप बजार (पालिका केन्द्र)',
    households: 911,
    malePopulation: 1622,
    femalePopulation: 1614,
    totalPopulation: 3236,
    areaSqKm: 21.40,
    literacyRate: 79.1,
    mainSettlement: 'थाङपालधाप बजार, रातोमाटो, बेसीटोल',
    healthFacilities: '१ प्राथमिक स्वास्थ्य केन्द्र',
    schools: '३ सामुदायिक विद्यालय, १ क्याम्पस'
  },
  {
    wardNo: 7,
    name: 'भोटेनाम्लाङ (Bhotenamlang)',
    chairperson: 'सुके तामाङ',
    secretary: 'कमल श्रेष्ठ',
    phone: '९७४९३२६६०७',
    email: 'panchpokharimun7@gmail.com',
    officeLocation: 'भोटेनाम्लाङ बजार',
    households: 1025,
    malePopulation: 1795,
    femalePopulation: 1845,
    totalPopulation: 3640,
    areaSqKm: 22.90,
    literacyRate: 70.8,
    mainSettlement: 'भोटेनाम्लाङ, लप्सीफेदी, चिलाउने',
    healthFacilities: '१ स्वास्थ्य चौकी',
    schools: '४ सामुदायिक विद्यालय'
  },
  {
    wardNo: 8,
    name: 'लागर्चे (Lagarche)',
    chairperson: 'विष्णु बहादुर खड्का',
    secretary: 'सुरेश लामा',
    phone: '९७४९३२६६०८',
    email: 'panchpokharimun8@gmail.com',
    officeLocation: 'लागर्चे भञ्ज्याङ',
    households: 664,
    malePopulation: 1135,
    femalePopulation: 1220,
    totalPopulation: 2355,
    areaSqKm: 19.80,
    literacyRate: 71.0,
    mainSettlement: 'लागर्चे, काभ्रे, गैरीगाउँ',
    healthFacilities: '१ स्वास्थ्य चौकी',
    schools: '३ सामुदायिक विद्यालय'
  }
];

export const WardsManagementTab: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedWardNo, setSelectedWardNo] = useState<number>(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingWard, setEditingWard] = useState<any>(null);
  const [editModalTab, setEditModalTab] = useState<'intro' | 'geo' | 'demo'>('intro');
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const toPairRows = (raw: any): Array<{ key: string; value: string }> => {
    if (!raw) return [];
    if (Array.isArray(raw)) {
      return raw
        .map((item: any) => ({
          key: String(item?.group || item?.name || item?.label || ''),
          value: String(item?.percentage ?? item?.value ?? ''),
        }))
        .filter((r) => r.key);
    }
    if (typeof raw === 'object') {
      return Object.entries(raw).map(([k, v]) => ({ key: String(k), value: String(v ?? '') }));
    }
    return [];
  };

  const pairsToRecord = (rows: Array<{ key: string; value: string }>): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const r of rows) {
      const k = r.key.trim();
      if (!k) continue;
      const num = Number(r.value);
      out[k] = Number.isFinite(num) ? num : 0;
    }
    return out;
  };

  const openEditModal = (ward: any) => {
    setSaveFeedback(null);
    setEditModalTab('intro');
    setEditingWard({
      ...ward,
      description: ward.description || '',
      secretary: ward.secretary || '',
      email: ward.email || '',
      mainSettlement: ward.mainSettlement || '',
      literacyRate: ward.literacyRate ?? 0,
      schoolsCount: typeof ward.schools === 'number' ? ward.schools : (parseInt(String(ward.schools || '0'), 10) || 0),
      healthPostsCount: typeof ward.healthPosts === 'number' ? ward.healthPosts : (parseInt(String(ward.healthFacilities || '0'), 10) || 0),
      centerLat: ward.centerLat ?? '',
      centerLng: ward.centerLng ?? '',
      panoramaUrl: ward.panoramaUrl || '',
      boundaries: {
        east: ward.boundaries?.east || '',
        west: ward.boundaries?.west || '',
        north: ward.boundaries?.north || '',
        south: ward.boundaries?.south || '',
      },
      casteRows: toPairRows(ward.casteDistribution),
      tongueRows: toPairRows(ward.motherTongues),
      ageRows: toPairRows(ward.ageDistribution),
    });
    setIsEditModalOpen(true);
  };

  const { tenantId, settings } = useTenant();

  // Fetch wards from backend
  const { data: dbWards = [] } = useQuery({
    queryKey: ['wards-profile', tenantId],
    queryFn: () => municipalityApi.getWards(),
  });

  // Single Source of Truth: Fetch authoritative elected representatives
  const { data: representatives = [] } = useQuery({
    queryKey: ['representatives', tenantId],
    queryFn: () => representativesApi.getAll(),
  });

  const wards = useMemo(() => {
    const isPanchpokhari = isPanchpokhariTenant(tenantId);
    if (Array.isArray(dbWards) && dbWards.length > 0) {
      return (dbWards as any[]).map((dbW: any) => {
        const wNo = Number(dbW.wardNo || dbW.wardNumber || dbW.ward_number || 1);
        const repMatch = (representatives as Representative[]).find(
          (r: Representative) =>
            r.isCurrent !== false &&
            (Number(r.wardNo) === wNo ||
              (r.designation && r.designation.includes(`वडा नं. ${wNo}`)))
        );
        const defMatch = isPanchpokhari ? DEFAULT_WARDS.find((d) => d.wardNo === wNo) : undefined;

        return {
          ...(defMatch || {}),
          ...dbW,
          id: dbW.id,
          wardNo: wNo,
          name: dbW.name || defMatch?.name || `वडा नं. ${wNo}`,
          chairperson: repMatch?.name || dbW.chairperson || dbW.wardChairName || dbW.ward_chair_name || defMatch?.chairperson || '',
          secretary: dbW.secretary || defMatch?.secretary || 'वडा सचिव',
          phone: repMatch?.phone || dbW.phone || defMatch?.phone || '',
          email: repMatch?.email || dbW.email || defMatch?.email || '',
          officeLocation: dbW.officeLocation || defMatch?.officeLocation || '',
          totalPopulation: dbW.totalPopulation || dbW.population || dbW.total_population || defMatch?.totalPopulation || 0,
          malePopulation: dbW.malePopulation || dbW.male_population || defMatch?.malePopulation || 0,
          femalePopulation: dbW.femalePopulation || dbW.female_population || defMatch?.femalePopulation || 0,
          households: dbW.households || defMatch?.households || 0,
          areaSqKm: dbW.areaSqKm || dbW.area_sq_km || defMatch?.areaSqKm || 0,
          repPhotoUrl: repMatch?.photoUrl,
          repParty: repMatch?.politicalParty,
          repId: repMatch?.id,
        };
      }).sort((a, b) => a.wardNo - b.wardNo);
    }

    if (!isPanchpokhari) {
      return [];
    }

    return DEFAULT_WARDS.map((def) => {
      const repMatch = (representatives as Representative[]).find(
        (r: Representative) =>
          r.isCurrent !== false &&
          (Number(r.wardNo) === def.wardNo ||
            (r.designation && r.designation.includes(`वडा नं. ${def.wardNo}`)))
      );

      return {
        ...def,
        chairperson: repMatch?.name || def.chairperson,
        phone: repMatch?.phone || def.phone,
        email: repMatch?.email || def.email,
        repPhotoUrl: repMatch?.photoUrl,
        repParty: repMatch?.politicalParty,
        repId: repMatch?.id,
      };
    });
  }, [dbWards, representatives, tenantId]);

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      const wardNo = Number(data.wardNo || data.wardNumber || 1);
      const payload = {
        wardNumber: wardNo,
        wardNo,
        name: data.name,
        description: data.description || '',
        wardChairName: data.chairperson || '',
        chairperson: data.chairperson || '',
        secretary: data.secretary || '',
        phone: data.phone || '',
        email: data.email || '',
        officeLocation: data.officeLocation || '',
        totalPopulation: Number(data.totalPopulation || 0),
        population: Number(data.totalPopulation || 0),
        malePopulation: Number(data.malePopulation || 0),
        femalePopulation: Number(data.femalePopulation || 0),
        households: Number(data.households || 0),
        literacyRate: data.literacyRate !== '' && data.literacyRate !== undefined ? Number(data.literacyRate) : undefined,
        areaSqKm: data.areaSqKm !== '' && data.areaSqKm !== undefined ? Number(data.areaSqKm) : undefined,
        schools: data.schoolsCount !== '' && data.schoolsCount !== undefined ? Number(data.schoolsCount) : undefined,
        healthPosts: data.healthPostsCount !== '' && data.healthPostsCount !== undefined ? Number(data.healthPostsCount) : undefined,
        mainSettlement: data.mainSettlement || '',
        boundaries: {
          east: data.boundaries?.east || '',
          west: data.boundaries?.west || '',
          north: data.boundaries?.north || '',
          south: data.boundaries?.south || '',
        },
        centerLat: data.centerLat !== '' && data.centerLat !== null && data.centerLat !== undefined ? Number(data.centerLat) : undefined,
        centerLng: data.centerLng !== '' && data.centerLng !== null && data.centerLng !== undefined ? Number(data.centerLng) : undefined,
        panoramaUrl: data.panoramaUrl || '',
        casteDistribution: Array.isArray(data.casteRows) ? pairsToRecord(data.casteRows) : undefined,
        motherTongues: Array.isArray(data.tongueRows) ? pairsToRecord(data.tongueRows) : undefined,
        ageDistribution: Array.isArray(data.ageRows) ? pairsToRecord(data.ageRows) : undefined,
      };

      let res;
      if (data.id || wardNo > 0) {
        try {
          res = await municipalityApi.updateWard(String(wardNo), payload as any);
        } catch (err: any) {
          if (err?.response?.status === 404) {
            res = await municipalityApi.createWard(payload as any);
          } else {
            throw err;
          }
        }
      } else {
        res = await municipalityApi.createWard(payload as any);
      }

      // Two-way sync: update representative record if chair name or phone was changed
      if (data.repId && (data.chairperson || data.phone)) {
        try {
          await representativesApi.update(data.repId, {
            name: data.chairperson,
            phone: data.phone,
          });
        } catch (e) {
          console.error('Failed to sync representative', e);
        }
      }
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wards-profile'] });
      queryClient.invalidateQueries({ queryKey: ['wards'] });
      queryClient.invalidateQueries({ queryKey: ['representatives'] });
      setSaveFeedback({ type: 'success', text: `वडा नं. ${editingWard?.wardNo || ''} को विवरण सफलतापूर्वक सुरक्षित गरियो!` });
      setIsEditModalOpen(false);
      setEditingWard(null);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.detail || err?.message || 'विवरण सुरक्षित गर्न सकिएन। कृपया एडमिन वा वडा प्रयोगकर्ताबाट लग-इन गर्नुहोस्।';
      setSaveFeedback({ type: 'error', text: String(msg) });
    }
  });

  const activeWard = wards.find((w) => w.wardNo === selectedWardNo) || wards[0];

  const filteredWards = wards.filter(
    (w) =>
      !searchTerm ||
      w.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.chairperson.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.mainSettlement.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* WARD SELECTION STRIP */}
      <div className="palika-glass-card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h4 style={{ margin: 0, fontWeight: 900, fontSize: '1rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Building2 size={18} className="text-blue-600" />
              {settings?.palika_name || 'पालिका'}का सबै वडाहरू ({wards.length > 0 ? `Wards 1 - ${wards.length}` : 'Wards'})
            </h4>
            <span style={{ fontSize: '0.78rem', color: '#64748b' }}>वडा चयन गरी विस्तृत प्रोफाइल, नक्सा र सम्पर्क विवरण हेर्नुहोस्</span>
          </div>

          <div style={{ position: 'relative', width: '220px' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="वडा वा बस्ती खोज्नुहोस्..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.38rem 0.65rem 0.38rem 2rem',
                borderRadius: '8px',
                border: '1.5px solid #cbd5e1',
                fontSize: '0.82rem',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>
        </div>

        <div className="palika-ward-chip-track">
          {wards.map((w) => {
            const isSelected = selectedWardNo === w.wardNo;
            return (
              <button
                key={w.wardNo}
                type="button"
                onClick={() => setSelectedWardNo(w.wardNo)}
                className={`palika-ward-chip ${isSelected ? 'active' : ''}`}
              >
                <span>वडा नं. {w.wardNo}</span>
                <span style={{ fontSize: '0.75rem', opacity: isSelected ? 0.9 : 0.7 }}>({w.name.split(' ')[0]})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ACTIVE WARD SPOTLIGHT HERO CARD */}
      <div className="palika-glass-card" style={{ padding: '1.75rem', borderLeft: '5px solid #0f4c81' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '1.25rem', marginBottom: '1.25rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <span style={{ padding: '3px 10px', borderRadius: '6px', backgroundColor: '#0f4c81', color: '#ffffff', fontWeight: 800, fontSize: '0.82rem' }}>
                वडा नं. {activeWard.wardNo}
              </span>
              <span style={{ fontSize: '0.82rem', color: '#047857', fontWeight: 700, backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '4px' }}>
                क्षेत्रफल: {activeWard.areaSqKm} व.कि.मि.
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 900, color: '#0f172a' }}>
              {activeWard.name}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.4rem', fontSize: '0.86rem', color: '#475569', flexWrap: 'wrap' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <MapPin size={15} color="#0284c7" />
                कार्यालय स्थान: <strong>{activeWard.officeLocation}</strong>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Phone size={15} color="#059669" />
                सम्पर्क: <strong>{activeWard.phone}</strong>
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Link
              to={`/facilities/ward_office/w_${activeWard.wardNo}`}
              style={{
                padding: '0.5rem 0.9rem',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                border: '1.5px solid #0f4c81',
                backgroundColor: '#eff6ff',
                color: '#0f4c81',
                textDecoration: 'none'
              }}
            >
              <ExternalLink size={14} />
              पूर्ण वडा प्रोफाइल
            </Link>
            <button
              type="button"
              onClick={() => openEditModal(activeWard)}
              className="gov-btn gov-btn-outline"
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                border: '1.5px solid #cbd5e1',
                backgroundColor: '#ffffff',
                cursor: 'pointer'
              }}
            >
              <Edit2 size={14} />
              वडा विवरण सम्पादन गर्नुहोस्
            </button>
          </div>
        </div>

        {saveFeedback && saveFeedback.type === 'success' && (
          <div style={{ marginBottom: '1rem', padding: '0.7rem 1rem', borderRadius: '8px', background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontSize: '0.84rem', fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>✓ {saveFeedback.text}</span>
            <button type="button" onClick={() => setSaveFeedback(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#065f46' }}><X size={15} /></button>
          </div>
        )}

        {activeWard.description && (
          <div style={{ marginBottom: '1.25rem', padding: '0.9rem 1.1rem', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', borderLeft: '3px solid #0f4c81' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f4c81', marginBottom: '4px' }}>📖 वडाको परिचय:</div>
            <div style={{ fontSize: '0.86rem', color: '#334155', lineHeight: 1.65, whiteSpace: 'pre-line' }}>{activeWard.description}</div>
          </div>
        )}

        {/* 4 Metrics Row — Unified Typography & Card Style */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem', marginBottom: '1.25rem' }}>
          <div style={{ padding: '1.05rem 1.15rem', borderRadius: '12px', background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #0f4c81', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700 }}>कुल जनसंख्या</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0f172a', margin: '4px 0 3px', lineHeight: 1.2 }}>
              {activeWard.totalPopulation.toLocaleString()} जना
            </div>
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
              पुरुष: {activeWard.malePopulation} • महिला: {activeWard.femalePopulation}
            </div>
          </div>

          <div style={{ padding: '1.05rem 1.15rem', borderRadius: '12px', background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #0284c7', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700 }}>कुल घरधुरी</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0f172a', margin: '4px 0 3px', lineHeight: 1.2 }}>
              {activeWard.households} घरधुरी
            </div>
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
              औसत परिवार: {activeWard.households > 0 ? (activeWard.totalPopulation / activeWard.households).toFixed(2) : '—'} जना/घर
            </div>
          </div>

          <div style={{ padding: '1.05rem 1.15rem', borderRadius: '12px', background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #059669', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700 }}>साक्षरता दर</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0f172a', margin: '4px 0 3px', lineHeight: 1.2 }}>
              {activeWard.literacyRate}%
            </div>
            <div style={{ fontSize: '0.8rem', color: '#047857', fontWeight: 600 }}>
              वडागत शैक्षिक सूचक
            </div>
          </div>

          <div style={{ padding: '1.05rem 1.15rem', borderRadius: '12px', background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #d97706', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700 }}>जनघनत्व</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0f172a', margin: '4px 0 3px', lineHeight: 1.2 }}>
              {activeWard.areaSqKm > 0 ? (activeWard.totalPopulation / activeWard.areaSqKm).toFixed(1) : '—'} <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569' }}>जना/व.कि.मि.</span>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
              कुल क्षेत्रफल: {activeWard.areaSqKm} व.कि.मि.
            </div>
          </div>
        </div>

        {/* Administration & Settlements — Unified 3-Column Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
          <div style={{ padding: '1.05rem 1.15rem', borderRadius: '12px', background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #0f4c81', boxShadow: '0 1px 3px rgba(15,23,42,0.04)', position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
              <strong style={{ color: '#0f172a', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldCheck size={16} color="#0f4c81" />
                वडा नेतृत्व तथा कर्मचारी
              </strong>
              <Link
                to="/app/representatives"
                title="जनप्रतिनिधि व्यवस्थापनमा जानुहोस् (Single Source of Truth)"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  color: '#0284c7',
                  background: '#f0f9ff',
                  border: '1px solid #bae6fd',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  textDecoration: 'none',
                }}
              >
                <CheckCircle2 size={12} color="#059669" />
                एकीकृत
              </Link>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginTop: '6px' }}>
              {activeWard.repPhotoUrl ? (
                <img
                  src={activeWard.repPhotoUrl}
                  alt={activeWard.chairperson}
                  style={{ width: '50px', height: '50px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #0f4c81', flexShrink: 0 }}
                />
              ) : (
                <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#eff6ff', color: '#0f4c81', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '0.92rem', flexShrink: 0, border: '1.5px solid #bfdbfe' }}>
                  {activeWard.chairperson ? activeWard.chairperson.substring(0, 2) : 'वअ'}
                </div>
              )}
              <div style={{ fontSize: '0.83rem', color: '#334155', lineHeight: 1.65, flex: 1 }}>
                <div>
                  वडा अध्यक्ष: <strong style={{ color: '#0f172a' }}>{activeWard.chairperson}</strong>
                  {activeWard.repParty && (
                    <span style={{ marginLeft: '6px', fontSize: '0.72rem', background: '#e0f2fe', color: '#0369a1', padding: '1px 7px', borderRadius: '4px', fontWeight: 600 }}>
                      {activeWard.repParty}
                    </span>
                  )}
                </div>
                <div>वडा सचिव: <strong>{activeWard.secretary}</strong></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Phone size={13} color="#059669" />
                  <span>सम्पर्क: <strong style={{ color: '#047857' }}>{activeWard.phone}</strong></span>
                </div>
                {activeWard.email && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.8rem' }}>
                    <Mail size={13} color="#0284c7" />
                    <a href={`mailto:${activeWard.email}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}>{activeWard.email}</a>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div style={{ padding: '1.05rem 1.15rem', borderRadius: '12px', background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #059669', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
            <strong style={{ color: '#0f172a', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '0.6rem', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
              <Home size={15} color="#059669" />
              मुख्य बस्ती तथा टोलहरू
            </strong>
            <div style={{ fontSize: '0.83rem', color: '#334155', lineHeight: 1.65 }}>
              {activeWard.mainSettlement || 'प्रविष्ट गर्न बाँकी'}
            </div>
          </div>

          <div style={{ padding: '1.05rem 1.15rem', borderRadius: '12px', background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #d97706', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
            <strong style={{ color: '#0f172a', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '0.6rem', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
              <Building2 size={15} color="#d97706" />
              प्रमुख पूर्वाधार तथा सेवा
            </strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.83rem', color: '#334155', lineHeight: 1.6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>स्वास्थ्य संस्था</span>
                <strong>{activeWard.healthFacilities || activeWard.healthPosts || '—'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>शैक्षिक संस्था (विद्यालय)</span>
                <strong>{activeWard.schools || '—'}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* COMPREHENSIVE WARD POPULATION (14) & HOUSEHOLD ECONOMIC (10) PROFILE */}
      <WardSocioEconomicProfilePanel
        wardNumber={activeWard.wardNo ?? activeWard.wardNumber ?? 1}
        wardName={activeWard.name}
      />

      {/* ALL WARDS COMPARATIVE TABLE */}
      <div className="palika-glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1rem 1.4rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: '#0f172a' }}>
              ८ वटै वडाहरूको एकीकृत तुलनात्मक तालिका (Wards Comparative Matrix)
            </h4>
            <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
              वडा अध्यक्ष र सम्पर्क विवरण सिधै 'जनप्रतिनिधि व्यवस्थापन' मार्फत एकीकृत गरिएको छ।
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Link
              to="/app/representatives"
              style={{
                fontSize: '0.76rem',
                color: '#0f4c81',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: '#f0f9ff',
                padding: '4px 10px',
                borderRadius: '6px',
                border: '1px solid #bae6fd'
              }}
            >
              <Users size={13} />
              जनप्रतिनिधि व्यवस्थापन
            </Link>
            <span className="agri-badge agri-badge-success">{wards.length} वडाहरू</span>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="agri-pro-table">
            <thead>
              <tr>
                <th style={{ padding: '0.85rem 1.2rem' }}>वडा नं.</th>
                <th>वडाको नाम</th>
                <th>वडा अध्यक्ष (जनप्रतिनिधि)</th>
                <th>कार्यालय स्थान</th>
                <th style={{ textAlign: 'right' }}>घरधुरी</th>
                <th style={{ textAlign: 'right' }}>कुल जनसंख्या</th>
                <th style={{ textAlign: 'right' }}>क्षेत्रफल (sq.km)</th>
                <th style={{ textAlign: 'center' }}>साक्षरता दर</th>
                <th style={{ textAlign: 'center' }}>कार्य</th>
              </tr>
            </thead>
            <tbody>
              {filteredWards.map((w) => (
                <tr key={w.wardNo} style={{ backgroundColor: selectedWardNo === w.wardNo ? '#f0f9ff' : 'transparent' }}>
                  <td style={{ padding: '0.85rem 1.2rem', fontWeight: 800, color: '#0f4c81' }}>
                    वडा {w.wardNo}
                  </td>
                  <td style={{ fontWeight: 800, color: '#0f172a' }}>{w.name}</td>
                  <td style={{ color: '#0f172a' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {w.repPhotoUrl ? (
                        <img
                          src={w.repPhotoUrl}
                          alt=""
                          style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover', border: '1px solid #cbd5e1' }}
                        />
                      ) : (
                        <div style={{ width: '26px', height: '26px', borderRadius: '50%', background: '#e0e7ff', color: '#3730a3', fontSize: '0.72rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {w.chairperson ? w.chairperson.substring(0, 1) : 'व'}
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{w.chairperson}</div>
                        <div style={{ fontSize: '0.74rem', color: '#059669', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Phone size={10} />
                          {w.phone}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: '#64748b', fontSize: '0.82rem' }}>{w.officeLocation}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700 }}>{w.households}</td>
                  <td style={{ textAlign: 'right', fontWeight: 800, color: '#047857' }}>{w.totalPopulation.toLocaleString()}</td>
                  <td style={{ textAlign: 'right', color: '#64748b' }}>{w.areaSqKm}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ padding: '2px 8px', borderRadius: '4px', background: '#ecfdf5', color: '#047857', fontWeight: 700, fontSize: '0.78rem' }}>
                      {w.literacyRate}%
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedWardNo(w.wardNo)}
                        style={{ padding: '3px 9px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f4c81', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        विवरण हेर्नुहोस्
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedWardNo(w.wardNo);
                          openEditModal(w);
                        }}
                        style={{ padding: '3px 9px', borderRadius: '6px', border: '1px solid #0f4c81', background: '#eff6ff', color: '#0f4c81', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                      >
                        <Edit2 size={11} />
                        सम्पादन
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* COMPREHENSIVE EDIT WARD MODAL (All Fields for Wards 1-8) */}
      {isEditModalOpen && editingWard && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.68)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '1rem' }}>
          <div className="palika-glass-card" style={{ maxWidth: '760px', width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', background: '#ffffff', boxShadow: '0 25px 50px rgba(0,0,0,0.28)', overflow: 'hidden', borderRadius: '14px' }}>
            {/* Modal Header */}
            <div style={{ padding: '1.1rem 1.4rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
              <div>
                <h4 style={{ margin: 0, fontWeight: 900, fontSize: '1.12rem', color: '#0f172a' }}>
                  वडा नं. {editingWard.wardNo} — पूर्ण विवरण अद्यावधिक
                </h4>
                <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                  वडा परिचय, जनप्रतिनिधि/सम्पर्क, चारकिल्ला सिमाना, GPS, जनसाङ्ख्यिकी र पूर्वाधार सबै सम्पादन गर्नुहोस्
                </span>
              </div>
              <button type="button" onClick={() => setIsEditModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569' }}>
                <X size={20} />
              </button>
            </div>

            {/* Section Tabs */}
            <div style={{ display: 'flex', gap: '6px', padding: '0.75rem 1.4rem', borderBottom: '1px solid #e2e8f0', background: '#ffffff', flexWrap: 'wrap' }}>
              {[
                { key: 'intro' as const, label: '🏛️ परिचय, नेतृत्व र बस्ती' },
                { key: 'geo' as const, label: '🧭 भूगोल, चारकिल्ला र GPS' },
                { key: 'demo' as const, label: '📊 जनसाङ्ख्यिकी र पूर्वाधार' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setEditModalTab(t.key)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: editModalTab === t.key ? '1.5px solid #0f4c81' : '1px solid #cbd5e1',
                    background: editModalTab === t.key ? '#0f4c81' : '#f8fafc',
                    color: editModalTab === t.key ? '#ffffff' : '#334155',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveMutation.mutate(editingWard);
              }}
              style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}
            >
              <div style={{ padding: '1.25rem 1.4rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.9rem', flex: 1 }}>
                {saveFeedback && saveFeedback.type === 'error' && (
                  <div style={{ padding: '0.7rem 0.9rem', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '0.82rem', fontWeight: 600 }}>
                    ⚠️ {saveFeedback.text}
                  </div>
                )}

                {/* TAB 1: परिचय, नेतृत्व र बस्ती */}
                {editModalTab === 'intro' && (
                  <>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>वडाको नाम *</label>
                      <input
                        type="text"
                        required
                        value={editingWard.name || ''}
                        onChange={(e) => setEditingWard({ ...editingWard, name: e.target.value })}
                        style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>वडाको विस्तृत परिचय तथा ऐतिहासिक पृष्ठभूमि</label>
                      <textarea
                        rows={4}
                        placeholder="वडाको ऐतिहासिक, भौगोलिक, सांस्कृतिक तथा प्रशासनिक परिचय लेख्नुहोस्..."
                        value={editingWard.description || ''}
                        onChange={(e) => setEditingWard({ ...editingWard, description: e.target.value })}
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem', boxSizing: 'border-box', fontFamily: 'inherit', lineHeight: 1.5 }}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>वडा अध्यक्ष *</label>
                        <input
                          type="text"
                          required
                          value={editingWard.chairperson || ''}
                          onChange={(e) => setEditingWard({ ...editingWard, chairperson: e.target.value })}
                          style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>वडा सचिव</label>
                        <input
                          type="text"
                          value={editingWard.secretary || ''}
                          onChange={(e) => setEditingWard({ ...editingWard, secretary: e.target.value })}
                          style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>सम्पर्क फोन</label>
                        <input
                          type="text"
                          value={editingWard.phone || ''}
                          onChange={(e) => setEditingWard({ ...editingWard, phone: e.target.value })}
                          style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>आधिकारिक इमेल</label>
                        <input
                          type="email"
                          placeholder="ward@panchpokharimun.gov.np"
                          value={editingWard.email || ''}
                          onChange={(e) => setEditingWard({ ...editingWard, email: e.target.value })}
                          style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>वडा कार्यालय स्थान / ठेगाना</label>
                      <input
                        type="text"
                        value={editingWard.officeLocation || ''}
                        onChange={(e) => setEditingWard({ ...editingWard, officeLocation: e.target.value })}
                        style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>मुख्य बस्ती तथा टोलहरू (अल्पविराम `,` ले छुट्याउनुहोस्)</label>
                      <textarea
                        rows={2}
                        placeholder="बाँसखर्क, सिङ्गाचे, डाँडाटोल, भन्ज्याङ"
                        value={editingWard.mainSettlement || ''}
                        onChange={(e) => setEditingWard({ ...editingWard, mainSettlement: e.target.value })}
                        style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem', boxSizing: 'border-box', fontFamily: 'inherit' }}
                      />
                    </div>
                  </>
                )}

                {/* TAB 2: भूगोल, चारकिल्ला र GPS */}
                {editModalTab === 'geo' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>कुल क्षेत्रफल (sq.km)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editingWard.areaSqKm ?? ''}
                          onChange={(e) => setEditingWard({ ...editingWard, areaSqKm: e.target.value })}
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>GPS अक्षांश (Latitude)</label>
                        <input
                          type="number"
                          step="0.000001"
                          placeholder="27.8951"
                          value={editingWard.centerLat ?? ''}
                          onChange={(e) => setEditingWard({ ...editingWard, centerLat: e.target.value })}
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>GPS देशान्तर (Longitude)</label>
                        <input
                          type="number"
                          step="0.000001"
                          placeholder="85.5980"
                          value={editingWard.centerLng ?? ''}
                          onChange={(e) => setEditingWard({ ...editingWard, centerLng: e.target.value })}
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>

                    <div style={{ padding: '0.9rem', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f4c81', marginBottom: '0.65rem' }}>🧭 चारकिल्ला सिमाना (Four-Direction Boundaries)</div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
                        {[
                          { key: 'east', label: 'पूर्व (East)' },
                          { key: 'west', label: 'पश्चिम (West)' },
                          { key: 'north', label: 'उत्तर (North)' },
                          { key: 'south', label: 'दक्षिण (South)' },
                        ].map((dir) => (
                          <div key={dir.key}>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>{dir.label}</label>
                            <input
                              type="text"
                              value={editingWard.boundaries?.[dir.key] || ''}
                              onChange={(e) =>
                                setEditingWard({
                                  ...editingWard,
                                  boundaries: { ...(editingWard.boundaries || {}), [dir.key]: e.target.value },
                                })
                              }
                              style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '0.84rem', boxSizing: 'border-box' }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>३६०° प्यानोरामा / आवरण फोटो URL (ऐच्छिक)</label>
                      <input
                        type="text"
                        placeholder="https://..."
                        value={editingWard.panoramaUrl || ''}
                        onChange={(e) => setEditingWard({ ...editingWard, panoramaUrl: e.target.value })}
                        style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem', boxSizing: 'border-box' }}
                      />
                    </div>
                  </>
                )}

                {/* TAB 3: जनसाङ्ख्यिकी र पूर्वाधार */}
                {editModalTab === 'demo' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.65rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>कुल जनसंख्या</label>
                        <input
                          type="number"
                          value={editingWard.totalPopulation ?? ''}
                          onChange={(e) => setEditingWard({ ...editingWard, totalPopulation: Number(e.target.value) })}
                          style={{ width: '100%', padding: '0.48rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>पुरुष जनसंख्या</label>
                        <input
                          type="number"
                          value={editingWard.malePopulation ?? ''}
                          onChange={(e) => setEditingWard({ ...editingWard, malePopulation: Number(e.target.value) })}
                          style={{ width: '100%', padding: '0.48rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>महिला जनसंख्या</label>
                        <input
                          type="number"
                          value={editingWard.femalePopulation ?? ''}
                          onChange={(e) => setEditingWard({ ...editingWard, femalePopulation: Number(e.target.value) })}
                          style={{ width: '100%', padding: '0.48rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.65rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>कुल घरधुरी</label>
                        <input
                          type="number"
                          value={editingWard.households ?? ''}
                          onChange={(e) => setEditingWard({ ...editingWard, households: Number(e.target.value) })}
                          style={{ width: '100%', padding: '0.48rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>साक्षरता दर (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={editingWard.literacyRate ?? ''}
                          onChange={(e) => setEditingWard({ ...editingWard, literacyRate: e.target.value })}
                          style={{ width: '100%', padding: '0.48rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>विद्यालय संख्या</label>
                        <input
                          type="number"
                          value={editingWard.schoolsCount ?? ''}
                          onChange={(e) => setEditingWard({ ...editingWard, schoolsCount: Number(e.target.value) })}
                          style={{ width: '100%', padding: '0.48rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>स्वास्थ्य संस्था</label>
                        <input
                          type="number"
                          value={editingWard.healthPostsCount ?? ''}
                          onChange={(e) => setEditingWard({ ...editingWard, healthPostsCount: Number(e.target.value) })}
                          style={{ width: '100%', padding: '0.48rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>

                    {/* Dynamic Key-Value Distribution Editors */}
                    {[
                      { field: 'casteRows', title: 'जातजातिगत वितरण (% वा संख्या)', keyPlaceholder: 'जस्तै: तामाङ / ह्योल्मो' },
                      { field: 'tongueRows', title: 'मातृभाषागत वितरण (% वा संख्या)', keyPlaceholder: 'जस्तै: तामाङ / नेपाली' },
                      { field: 'ageRows', title: 'उमेर समूहगत वितरण (% वा संख्या)', keyPlaceholder: 'जस्तै: १५-५९ वर्ष' },
                    ].map((section) => {
                      const rows: Array<{ key: string; value: string }> = editingWard[section.field] || [];
                      return (
                        <div key={section.field} style={{ padding: '0.8rem', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f4c81' }}>{section.title}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingWard({
                                  ...editingWard,
                                  [section.field]: [...rows, { key: '', value: '' }],
                                })
                              }
                              style={{ padding: '3px 9px', borderRadius: '6px', border: '1px solid #0f4c81', background: '#ffffff', color: '#0f4c81', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                            >
                              <Plus size={12} /> थप्नुहोस्
                            </button>
                          </div>
                          {rows.length === 0 ? (
                            <div style={{ fontSize: '0.76rem', color: '#64748b' }}>कुनै प्रविष्टि छैन — '+ थप्नुहोस्' थिचेर विवरण राख्नुहोस्।</div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              {rows.map((row, rIdx) => (
                                <div key={rIdx} style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                  <input
                                    type="text"
                                    placeholder={section.keyPlaceholder}
                                    value={row.key}
                                    onChange={(e) => {
                                      const next = rows.map((item, i) => (i === rIdx ? { ...item, key: e.target.value } : item));
                                      setEditingWard({ ...editingWard, [section.field]: next });
                                    }}
                                    style={{ flex: 2, padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                                  />
                                  <input
                                    type="number"
                                    step="0.1"
                                    placeholder="%"
                                    value={row.value}
                                    onChange={(e) => {
                                      const next = rows.map((item, i) => (i === rIdx ? { ...item, value: e.target.value } : item));
                                      setEditingWard({ ...editingWard, [section.field]: next });
                                    }}
                                    style={{ flex: 1, padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = rows.filter((_, i) => i !== rIdx);
                                      setEditingWard({ ...editingWard, [section.field]: next });
                                    }}
                                    style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '6px', padding: '5px 7px', cursor: 'pointer' }}
                                    title="हटाउनुहोस्"
                                  >
                                    <X size={13} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}
              </div>

              {/* Sticky Footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', padding: '0.95rem 1.4rem', borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  वडा नं. {editingWard.wardNo} मा गरिएको परिवर्तन सार्वजनिक वडा प्रोफाइलमा तुरुन्तै अद्यावधिक हुनेछ।
                </span>
                <div style={{ display: 'flex', gap: '0.6rem' }}>
                  <button type="button" onClick={() => setIsEditModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontWeight: 700, cursor: 'pointer' }}>
                    रद्द
                  </button>
                  <button type="submit" disabled={saveMutation.isPending} style={{ padding: '0.5rem 1.25rem', borderRadius: '8px', background: '#0f4c81', color: '#ffffff', border: 'none', fontWeight: 800, cursor: 'pointer' }}>
                    {saveMutation.isPending ? 'सुरक्षित हुँदैछ...' : 'परिवर्तन सुरक्षित गर्नुहोस्'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

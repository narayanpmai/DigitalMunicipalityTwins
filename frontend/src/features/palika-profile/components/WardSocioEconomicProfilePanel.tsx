import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  Home,
  Edit3,
  HeartHandshake,
  Briefcase,
  Landmark,
  Globe,
  TrendingUp,
  Save,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { useTenant } from '../../../context/TenantContext';
import { useAuth } from '../../../context/AuthContext';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';

export interface WardProfileSummaryData {
  wardNumber: number;
  wardName?: string;
  surveyedHouseholds: number;
  hasManualOverride?: boolean;
  population: {
    totalPopulation: number;
    male: number;
    female: number;
    otherGender: number;
    totalHouseholds: number;
    averageFamilySize: number;
    children0To5: number;
    children6To15: number;
    youth16To40: number;
    adult41To59: number;
    senior60Plus: number;
    disabilityTotal: number;
    disabilityByClass: Record<string, number>;
    singleWomen: number;
    singleMen: number;
    casteCommunities: Array<{ label: string; count: number }>;
    languageCommunities: Array<{ label: string; count: number }>;
    religionCommunities: Array<{ label: string; count: number }>;
    permanentPopulation: number;
    temporaryPopulation: number;
    inMigrationHouseholds: number;
    outMigrationHouseholds: number;
  };
  economic: {
    houseTypes: { pakki: number; ardhapakki: number; kachhi: number };
    landlessHouseholds: number;
    ownHouseHouseholds: number;
    rentedHouseHouseholds: number;
    incomeBands: Array<{ label: string; count: number }>;
    belowPovertyHouseholds: number;
    foreignMigrantsCount: number;
    remittanceDependentHouseholds: number;
    unemployedYouth: number;
    unemployedWomen: number;
    selfEmployedEntrepreneurs: number;
    bankAccountHouseholds: number;
    cooperativeHouseholds: number;
    socialSecurityBeneficiaries: number;
  };
}

interface Props {
  wardNumber: number;
  wardName: string;
}

const n = (v: number | string | null | undefined) => toNepaliDigits(Number(v || 0).toLocaleString('en-IN'));

export const WardSocioEconomicProfilePanel: React.FC<Props> = ({ wardNumber, wardName }) => {
  const { tenantId } = useTenant();
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const canEdit = isAuthenticated && !!user && !String(user.role || '').startsWith('public_');

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editPop, setEditPop] = useState<WardProfileSummaryData['population'] | null>(null);
  const [editEco, setEditEco] = useState<WardProfileSummaryData['economic'] | null>(null);

  const { data, isLoading } = useQuery<WardProfileSummaryData>({
    queryKey: ['ward-profile-summary', tenantId, wardNumber],
    queryFn: () => api.get(`/demographics/ward-profile-summary/${wardNumber}`),
    enabled: wardNumber > 0,
    staleTime: 60 * 1000,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: { population: any; economic: any }) =>
      api.put<WardProfileSummaryData>(`/demographics/ward-profile-summary/${wardNumber}`, payload),
    onSuccess: () => {
      toast.success(`वडा नं. ${toNepaliDigits(wardNumber)} को वस्तुस्थिति विवरण सुरक्षित गरियो!`);
      queryClient.invalidateQueries({ queryKey: ['ward-profile-summary', tenantId, wardNumber] });
      queryClient.invalidateQueries({ queryKey: ['ward-profile-summary-all', tenantId] });
      setIsEditOpen(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'विवरण सेभ गर्न समस्या आयो।');
    },
  });

  const openEditor = () => {
    if (!data) return;
    setEditPop(JSON.parse(JSON.stringify(data.population)));
    setEditEco(JSON.parse(JSON.stringify(data.economic)));
    setIsEditOpen(true);
  };

  if (isLoading || !data) {
    return (
      <div className="palika-glass-card" style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.88rem' }}>
        वडा नं. {toNepaliDigits(wardNumber)} को जनसांख्यिक तथा घरधुरी आर्थिक विवरण लोड हुँदैछ...
      </div>
    );
  }

  const p = data.population;
  const e = data.economic;
  const ageGroups = [
    { label: 'बालबालिका (०–५ वर्ष)', val: p.children0To5, color: '#0ea5e9' },
    { label: 'बालबालिका (६–१५ वर्ष)', val: p.children6To15, color: '#2563eb' },
    { label: 'युवा (१६–४० वर्ष)', val: p.youth16To40, color: '#059669' },
    { label: 'प्रौढ (४१–५९ वर्ष)', val: p.adult41To59, color: '#d97706' },
    { label: 'ज्येष्ठ नागरिक (६०+ वर्ष)', val: p.senior60Plus, color: '#7c3aed' },
  ];
  const maxAgeVal = Math.max(1, ...ageGroups.map((a) => a.val));
  const totalHousesTyped = Math.max(1, e.houseTypes.pakki + e.houseTypes.ardhapakki + e.houseTypes.kachhi);

  const numInputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.42rem 0.6rem',
    borderRadius: '7px',
    border: '1px solid #cbd5e1',
    fontSize: '0.84rem',
    boxSizing: 'border-box',
  };

  const cardStyle = (accent: string): React.CSSProperties => ({
    padding: '1.05rem 1.15rem',
    borderRadius: '12px',
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderTop: `3px solid ${accent}`,
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.55rem',
  });

  const cardTitleStyle: React.CSSProperties = {
    fontSize: '0.88rem',
    fontWeight: 800,
    color: '#0f172a',
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    paddingBottom: '0.5rem',
    borderBottom: '1px solid #f1f5f9',
  };

  const statRowStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.83rem',
    color: '#334155',
    lineHeight: 1.55,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', fontFamily: '"Noto Sans Devanagari", Inter, sans-serif' }}>
      {/* Header Ribbon */}
      <div
        className="palika-glass-card"
        style={{
          padding: '1.1rem 1.35rem',
          background: 'linear-gradient(90deg, #eff6ff 0%, #f8fafc 100%)',
          borderLeft: '4px solid #0f4c81',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div>
          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
            {wardName} — पूर्ण वस्तुस्थिति अध्ययन (जनसांख्यिक १४ + घरधुरी आर्थिक १० सूचक)
          </h4>
          <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '3px' }}>
            घरधुरी म्याट्रिक्स लगत ({n(data.surveyedHouseholds)} सर्भे घरधुरी) तथा जनसांख्यिकी विश्लेषणबाट प्रत्यक्ष एकीकृत
            {data.hasManualOverride && ' • वडा अद्यावधिक सक्रिय'}
          </div>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openEditor}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.52rem 1rem',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#0f4c81',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.83rem',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(15, 76, 129, 0.22)',
            }}
          >
            <Edit3 size={15} /> वडा तथ्याङ्क सम्पादन गर्नुहोस्
          </button>
        )}
      </div>

      {/* ── SECTION A: जनसांख्यिक तथ्याङ्क (१४ सूचक) ─────────────────────── */}
      <div className="palika-glass-card" style={{ padding: '1.35rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.7rem', marginBottom: '1.1rem' }}>
          <Users size={19} color="#0f4c81" />
          <h4 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>
            १. जनसांख्यिक तथ्याङ्क (Population Data — १४ सूचक)
          </h4>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem', marginBottom: '1.15rem' }}>
          {[
            {
              accent: '#0f4c81',
              label: 'कुल जनसंख्या तथा लैङ्गिक विवरण',
              value: `${n(p.totalPopulation)} जना`,
              sub: `महिला: ${n(p.female)} • पुरुष: ${n(p.male)} • अन्य: ${n(p.otherGender)}`,
            },
            {
              accent: '#059669',
              label: 'कुल घरधुरी र औसत परिवार आकार',
              value: `${n(p.totalHouseholds)} घरधुरी`,
              sub: `औसत आकार: ${toNepaliDigits(p.averageFamilySize)} जना/घर`,
            },
            {
              accent: '#d97706',
              label: 'स्थायी र अस्थायी बसोबास',
              value: `${n(p.permanentPopulation)} स्थायी`,
              sub: `अस्थायी बसोबास: ${n(p.temporaryPopulation)} जना`,
            },
            {
              accent: '#7c3aed',
              label: 'बसाइँसराइ (आएको / बाहिरिएको)',
              value: `+${n(p.inMigrationHouseholds)} / -${n(p.outMigrationHouseholds)}`,
              sub: `आएका: ${n(p.inMigrationHouseholds)} • गएका: ${n(p.outMigrationHouseholds)} परिवार`,
            },
          ].map((kpi) => (
            <div key={kpi.label} style={cardStyle(kpi.accent)}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>{kpi.label}</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0f172a', lineHeight: 1.2 }}>{kpi.value}</div>
              <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>{kpi.sub}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
          <div style={cardStyle('#0f4c81')}>
            <div style={cardTitleStyle}>
              <Users size={15} color="#0f4c81" />
              <span>उमेर समूह विवरण (बालबालिका, युवा र ज्येष्ठ नागरिक)</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {ageGroups.map((ag) => (
                <div key={ag.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    <span>{ag.label}</span>
                    <span style={{ color: ag.color }}>{n(ag.val)} जना</span>
                  </div>
                  <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.max(4, Math.round((ag.val / maxAgeVal) * 100))}%`, height: '100%', background: ag.color, borderRadius: '999px' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={cardStyle('#059669')}>
            <div style={cardTitleStyle}>
              <HeartHandshake size={15} color="#059669" />
              <span>अपाङ्गता, एकल नागरिक तथा सामुदायिक विवरण</span>
            </div>

            <div>
              <div style={{ fontSize: '0.83rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                अपाङ्गता अवस्था (जम्मा: {n(p.disabilityTotal)} जना) तथा एकल नागरिक
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', fontSize: '0.78rem' }}>
                {Object.entries(p.disabilityByClass || {}).map(([cls, cnt]) => (
                  <span key={cls} style={{ padding: '3px 9px', borderRadius: '999px', background: '#f8fafc', border: '1px solid #cbd5e1', fontWeight: 700, color: '#334155' }}>
                    {cls}: {n(cnt)}
                  </span>
                ))}
                <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#fdf2f8', border: '1px solid #fbcfe8', fontWeight: 700, color: '#9d174d' }}>
                  एकल महिला: {n(p.singleWomen)} • एकल पुरुष: {n(p.singleMen)}
                </span>
              </div>
            </div>

            <div style={{ paddingTop: '0.35rem', borderTop: '1px dashed #e2e8f0' }}>
              <div style={{ fontSize: '0.83rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>दलित, आदिवासी/जनजाति तथा समुदाय:</div>
              <div style={{ fontSize: '0.82rem', color: '#475569', lineHeight: 1.55 }}>
                {p.casteCommunities.length > 0
                  ? p.casteCommunities.map((c) => `${c.label} (${n(c.count)})`).join(' • ')
                  : 'घरधुरी सर्भे प्रविष्टि हुँदै गर्दा स्वतः अद्यावधिक हुन्छ।'}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', paddingTop: '0.35rem', borderTop: '1px dashed #e2e8f0', fontSize: '0.82rem' }}>
              <div>
                <strong style={{ color: '#0f172a', display: 'block', marginBottom: '2px' }}>मातृभाषा समुदाय:</strong>
                <span style={{ color: '#475569' }}>
                  {p.languageCommunities.length > 0 ? p.languageCommunities.map((l) => `${l.label} (${n(l.count)})`).join(', ') : 'प्रविष्ट हुँदै'}
                </span>
              </div>
              <div>
                <strong style={{ color: '#0f172a', display: 'block', marginBottom: '2px' }}>धर्म तथा संस्कृति:</strong>
                <span style={{ color: '#475569' }}>
                  {p.religionCommunities.length > 0 ? p.religionCommunities.map((r) => `${r.label} (${n(r.count)})`).join(', ') : 'प्रविष्ट हुँदै'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── SECTION B: घरधुरी तथा आर्थिक अवस्था (१० सूचक) — Balanced 3×2 Grid ── */}
      <div className="palika-glass-card" style={{ padding: '1.35rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.7rem', marginBottom: '1.1rem' }}>
          <Home size={19} color="#047857" />
          <h4 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>
            २. घरधुरी तथा आर्थिक अवस्था (Household & Economic Status — १० सूचक)
          </h4>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '1rem' }}>
          <div style={cardStyle('#0f4c81')}>
            <div style={cardTitleStyle}>
              <Home size={15} color="#0f4c81" />
              <span>१. घरको संरचना (पक्की / अर्धपक्की / कच्ची)</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={statRowStyle}>
                <span>पक्की घर</span>
                <strong>{n(e.houseTypes.pakki)} ({toNepaliDigits(Math.round((e.houseTypes.pakki / totalHousesTyped) * 100))}%)</strong>
              </div>
              <div style={statRowStyle}>
                <span>अर्धपक्की घर</span>
                <strong>{n(e.houseTypes.ardhapakki)} ({toNepaliDigits(Math.round((e.houseTypes.ardhapakki / totalHousesTyped) * 100))}%)</strong>
              </div>
              <div style={statRowStyle}>
                <span>कच्ची घर</span>
                <strong>{n(e.houseTypes.kachhi)} ({toNepaliDigits(Math.round((e.houseTypes.kachhi / totalHousesTyped) * 100))}%)</strong>
              </div>
            </div>
          </div>

          <div style={cardStyle('#0284c7')}>
            <div style={cardTitleStyle}>
              <Landmark size={15} color="#0284c7" />
              <span>२–३. आवास स्वामित्व तथा भूमिहीन अवस्था</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={statRowStyle}>
                <span>आफ्नै घरमा बस्ने</span>
                <strong style={{ color: '#047857' }}>{n(e.ownHouseHouseholds)} परिवार</strong>
              </div>
              <div style={statRowStyle}>
                <span>भाडामा बस्ने</span>
                <strong style={{ color: '#0284c7' }}>{n(e.rentedHouseHouseholds)} परिवार</strong>
              </div>
              <div style={statRowStyle}>
                <span>घरविहीन / भूमिहीन (सुकुम्बासी)</span>
                <strong style={{ color: '#dc2626' }}>{n(e.landlessHouseholds)} परिवार</strong>
              </div>
            </div>
          </div>

          <div style={cardStyle('#d97706')}>
            <div style={cardTitleStyle}>
              <TrendingUp size={15} color="#d97706" />
              <span>४–५. मासिक आम्दानी र गरिबीको रेखा</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              {e.incomeBands.map((ib) => (
                <div key={ib.label} style={statRowStyle}>
                  <span>{ib.label}</span>
                  <strong>{n(ib.count)}</strong>
                </div>
              ))}
              <div style={{ ...statRowStyle, marginTop: '4px', paddingTop: '6px', borderTop: '1px dashed #cbd5e1', color: '#b91c1c', fontWeight: 700 }}>
                <span>न्यून आय / गरिबी रेखामुनि</span>
                <strong>{n(e.belowPovertyHouseholds)} परिवार</strong>
              </div>
            </div>
          </div>

          <div style={cardStyle('#2563eb')}>
            <div style={cardTitleStyle}>
              <Globe size={15} color="#2563eb" />
              <span>६. वैदेशिक रोजगारी तथा रेमिट्यान्स</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={statRowStyle}>
                <span>वैदेशिक रोजगारीमा रहेका</span>
                <strong>{n(e.foreignMigrantsCount)} जना</strong>
              </div>
              <div style={statRowStyle}>
                <span>रेमिट्यान्समा निर्भर परिवार</span>
                <strong>{n(e.remittanceDependentHouseholds)} परिवार</strong>
              </div>
            </div>
          </div>

          <div style={cardStyle('#059669')}>
            <div style={cardTitleStyle}>
              <Briefcase size={15} color="#059669" />
              <span>७–८. रोजगारी तथा स्थानीय उद्यमशीलता</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={statRowStyle}>
                <span>बेरोजगार युवा</span>
                <strong>{n(e.unemployedYouth)} जना</strong>
              </div>
              <div style={statRowStyle}>
                <span>बेरोजगार महिला</span>
                <strong>{n(e.unemployedWomen)} जना</strong>
              </div>
              <div style={statRowStyle}>
                <span>स्वरोजगार तथा स्थानीय उद्यमी</span>
                <strong style={{ color: '#047857' }}>{n(e.selfEmployedEntrepreneurs)} जना</strong>
              </div>
            </div>
          </div>

          <div style={cardStyle('#b45309')}>
            <div style={cardTitleStyle}>
              <HeartHandshake size={15} color="#b45309" />
              <span>९–१०. वित्तीय पहुँच र सामाजिक सुरक्षा</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={statRowStyle}>
                <span>बैंक खाता भएका परिवार</span>
                <strong>{n(e.bankAccountHouseholds)}</strong>
              </div>
              <div style={statRowStyle}>
                <span>सहकारीमा आबद्ध परिवार</span>
                <strong>{n(e.cooperativeHouseholds)}</strong>
              </div>
              <div style={{ ...statRowStyle, marginTop: '4px', paddingTop: '6px', borderTop: '1px dashed #cbd5e1', color: '#b45309', fontWeight: 700 }}>
                <span>सामाजिक सुरक्षा भत्ता प्राप्तकर्ता</span>
                <strong>{n(e.socialSecurityBeneficiaries)} जना</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── DYNAMIC EDIT MODAL FOR ALL 24 WARD INDICATORS ────────────────── */}
      {isEditOpen && editPop && editEco && (
        <div
          onClick={() => setIsEditOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            onClick={(ev) => ev.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '860px',
              maxHeight: '90vh',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.3)',
            }}
          >
            <div style={{ padding: '1rem 1.35rem', background: '#0f4c81', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>{wardName} — वडा वस्तुस्थिति तथ्याङ्क सम्पादन</h3>
                <div style={{ fontSize: '0.74rem', color: '#bae6fd' }}>१४ जनसांख्यिक र १० घरधुरी/आर्थिक सूचक (प्रगति प्रतिवेदन पुस्तकमा स्वतः सिङ्क हुन्छ)</div>
              </div>
              <button type="button" onClick={() => setIsEditOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1.15rem 1.35rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div>
                <h4 style={{ margin: '0 0 0.65rem', fontSize: '0.92rem', fontWeight: 800, color: '#0f4c81', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>
                  १. जनसांख्यिक तथ्याङ्क (Population Data)
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.65rem' }}>
                  {[
                    ['कुल जनसंख्या', 'totalPopulation'],
                    ['महिला', 'female'],
                    ['पुरुष', 'male'],
                    ['अन्य लैङ्गिक', 'otherGender'],
                    ['कुल घरधुरी', 'totalHouseholds'],
                    ['बालबालिका (०–५ वर्ष)', 'children0To5'],
                    ['बालबालिका (६–१५ वर्ष)', 'children6To15'],
                    ['युवा (१६–४० वर्ष)', 'youth16To40'],
                    ['प्रौढ (४१–५९ वर्ष)', 'adult41To59'],
                    ['ज्येष्ठ नागरिक (६०+)', 'senior60Plus'],
                    ['अपाङ्गता कुल संख्या', 'disabilityTotal'],
                    ['एकल महिला', 'singleWomen'],
                    ['एकल पुरुष', 'singleMen'],
                    ['स्थायी बसोबास', 'permanentPopulation'],
                    ['अस्थायी बसोबास', 'temporaryPopulation'],
                    ['बसाइँसराइ आएका परिवार', 'inMigrationHouseholds'],
                    ['बसाइँसराइ गएका परिवार', 'outMigrationHouseholds'],
                  ].map(([lbl, key]) => (
                    <label key={key} style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      <span>{lbl}</span>
                      <input
                        type="number"
                        min={0}
                        value={(editPop as any)[key] ?? 0}
                        onChange={(ev) => setEditPop({ ...editPop, [key]: Number(ev.target.value || 0) })}
                        style={numInputStyle}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <h4 style={{ margin: '0 0 0.65rem', fontSize: '0.92rem', fontWeight: 800, color: '#047857', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>
                  २. घरधुरी तथा आर्थिक अवस्था (Household & Economic Status)
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.65rem' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span>पक्की घर</span>
                    <input type="number" min={0} value={editEco.houseTypes.pakki} onChange={(ev) => setEditEco({ ...editEco, houseTypes: { ...editEco.houseTypes, pakki: Number(ev.target.value || 0) } })} style={numInputStyle} />
                  </label>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span>अर्धपक्की घर</span>
                    <input type="number" min={0} value={editEco.houseTypes.ardhapakki} onChange={(ev) => setEditEco({ ...editEco, houseTypes: { ...editEco.houseTypes, ardhapakki: Number(ev.target.value || 0) } })} style={numInputStyle} />
                  </label>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span>कच्ची घर</span>
                    <input type="number" min={0} value={editEco.houseTypes.kachhi} onChange={(ev) => setEditEco({ ...editEco, houseTypes: { ...editEco.houseTypes, kachhi: Number(ev.target.value || 0) } })} style={numInputStyle} />
                  </label>
                  {[
                    ['आफ्नै घरमा बस्ने परिवार', 'ownHouseHouseholds'],
                    ['भाडामा बस्ने परिवार', 'rentedHouseHouseholds'],
                    ['घरविहीन / भूमिहीन परिवार', 'landlessHouseholds'],
                    ['गरिबी रेखामुनि रहेका परिवार', 'belowPovertyHouseholds'],
                    ['वैदेशिक रोजगारीमा रहेका', 'foreignMigrantsCount'],
                    ['रेमिट्यान्स निर्भर परिवार', 'remittanceDependentHouseholds'],
                    ['बेरोजगार युवा', 'unemployedYouth'],
                    ['बेरोजगार महिला', 'unemployedWomen'],
                    ['स्वरोजगार / स्थानीय उद्यमी', 'selfEmployedEntrepreneurs'],
                    ['बैंक खाता भएका परिवार', 'bankAccountHouseholds'],
                    ['सहकारी आबद्ध परिवार', 'cooperativeHouseholds'],
                    ['सामाजिक सुरक्षा भत्ता प्राप्तकर्ता', 'socialSecurityBeneficiaries'],
                  ].map(([lbl, key]) => (
                    <label key={key} style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      <span>{lbl}</span>
                      <input
                        type="number"
                        min={0}
                        value={(editEco as any)[key] ?? 0}
                        onChange={(ev) => setEditEco({ ...editEco, [key]: Number(ev.target.value || 0) })}
                        style={numInputStyle}
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ padding: '0.85rem 1.35rem', borderTop: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                रद्द गर्नुहोस्
              </button>
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate({ population: editPop, economic: editEco })}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', background: '#0f4c81', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
              >
                <Save size={15} /> {saveMutation.isPending ? 'सेभ हुँदैछ...' : 'सुरक्षित गर्नुहोस्'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

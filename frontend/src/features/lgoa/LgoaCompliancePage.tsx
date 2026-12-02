import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Scale,
  CheckCircle2,
  Circle,
  Building2,
  Layers,
  ShieldCheck,
  TrendingUp,
  FileText,
  Users,
  HeartPulse,
  GraduationCap,
  Trees,
  AlertTriangle,
  Landmark,
  ExternalLink,
  Calendar,
  Send,
} from 'lucide-react';
import { api } from '../../api/client';
import { useWardScope } from '../../utils/wardScope';
import { toNepaliDigits } from '../dashboard/DashboardOverview';

interface LgoaComplianceResponse {
  readinessScore: number;
  completedMilestones: number;
  totalMilestones: number;
  checklist: Record<string, boolean>;
  metrics: {
    wardsCount: number;
    totalProjects: number;
    wardLevelProjects: number;
    internalProjects: number;
    conditionalGrantProjects: number;
    matchingGrantProjects: number;
    specialGrantProjects: number;
    healthFacilitiesCount: number;
    schoolsCount: number;
    cooperativesCount: number;
    judicialCasesCount: number;
    dartaCount: number;
    chalaniCount: number;
    circularsCount: number;
    subordinateUnitsCount: number;
    circularCompliancePercent: number;
  };
}

const SEVEN_PLANNING_STEPS = [
  { step: '१', title: 'स्रोत अनुमान तथा बजेट सीमा', deadline: 'वैशाख मसान्त / जेठ १५', detail: 'संघ, प्रदेश र आन्तरिक आय प्रक्षेपण (दफा २४/६६)' },
  { step: '२', title: 'बस्ती / टोल भेलाबाट माग संकलन', deadline: 'जेठ दोस्रो साता', detail: 'समावेशी सहभागितामूलक योजना छनोट' },
  { step: '३', title: 'वडा समितिबाट प्राथमिकरण', deadline: 'जेठ मसान्त', detail: 'वडास्तरीय र पालिकास्तरीय योजना अलग–अलग वर्गीकरण' },
  { step: '४', title: 'विषयगत र एकीकृत योजना तर्जुमा', deadline: 'असार पहिलो साता', detail: 'विषयगत शाखा र बजेट तर्जुमा समिति समन्वय' },
  { step: '५', title: 'कार्यपालिकाबाट बजेट स्वीकृति', deadline: 'असार ९ भित्र', detail: 'आर्थिक र विनियोजन विधेयक मस्यौदा' },
  { step: '६', title: 'गाउँ/नगर सभामा पेश र पारित', deadline: 'असार १० पेश • असार मसान्त पारित', detail: 'ऐनको दफा ७१ बमोजिम अनिवार्य समयसीमा' },
  { step: '७', title: 'कार्यान्वयन, अनुगमन र फरफारक', deadline: 'साउन १ – आषाढ', detail: 'उपभोक्ता समिति, ठेक्का, ई-हाजिरी र सामाजिक परीक्षण' },
];

const CHECKLIST_METADATA: { id: string; group: 'schedule8' | 'schedule9'; section: string; label: string }[] = [
  { id: 'sec12_ward_services', group: 'schedule8', section: 'दफा १२', label: 'वडा समिति मार्फत ३६ सिफारिस तथा वडा-स्तर सेवा डेस्क सञ्चालन' },
  { id: 'sec24_resource_ceiling', group: 'schedule8', section: 'दफा २४/६६', label: 'स्रोत अनुमान तथा बजेट सीमा निर्धारण समिति बैठक र सीमा बाँडफाँट' },
  { id: 'sec24_ward_prioritization', group: 'schedule8', section: 'दफा २४(३)', label: 'बस्ती/टोल भेला र वडा समितिबाट योजना प्राथमिकरण सम्पन्न' },
  { id: 'sec24_asar10_budget', group: 'schedule8', section: 'दफा ७१', label: 'असार १० भित्र आगामी आ.व. को नीति, कार्यक्रम र बजेट सभामा पेश' },
  { id: 'sec24_asar30_approval', group: 'schedule8', section: 'दफा ७१(६)', label: 'असार मसान्तभित्र गाउँ/नगर सभाबाट बजेट सर्वसम्मत/बहुमतले पारित' },
  { id: 'sec47_judicial_classification', group: 'schedule8', section: 'दफा ४७', label: 'न्यायिक समिति विवादलाई दफा ४७(१) निरुपण र ४७(२) मेलमिलापमा वर्गीकरण' },
  { id: 'sec47_ward_mediation', group: 'schedule8', section: 'दफा ४७(२)', label: 'सबै वडामा सूचीकृत मेलमिलाप केन्द्र र मेलमिलापकर्ता रोस्टर अद्यावधिक' },
  { id: 'sec65_revenue_committee', group: 'schedule8', section: 'दफा ६५', label: 'राजस्व परामर्श समिति मार्फत कर/दस्तुर दररेट पुनरावलोकन' },
  { id: 'sec77_internal_audit', group: 'schedule8', section: 'दफा ७७', label: 'आन्तरिक लेखापरीक्षण तथा बेरुजु फर्स्यौट कार्ययोजना अद्यावधिक' },
  { id: 'sec78_public_hearing', group: 'schedule8', section: 'दफा ७८', label: 'प्रत्येक चौमासिक सार्वजनिक सुनुवाइ र सामाजिक परीक्षण प्रतिवेदन प्रकाशन' },
  { id: 'sec102_local_gazette', group: 'schedule8', section: 'दफा १०२', label: 'पारित ऐन, नियम, कार्यविधि तथा मापदण्ड स्थानीय राजपत्रमा प्रकाशन' },
  { id: 'sch9_grant_deduplication', group: 'schedule9', section: 'अनुसूची-९', label: 'सशर्त, समपूरक र विशेष अनुदानका आयोजना दोहोरोपन-मुक्त ट्यागिङ' },
  { id: 'sch9_mining_royalty_60_40', group: 'schedule9', section: 'अनुसूची-९', label: 'नदीजन्य खानी र प्राकृतिक स्रोत रोयल्टी ६०%/४०% प्रदेश–पालिका बाँडफाँट लेजर' },
  { id: 'sch9_hmis_iemis_sync', group: 'schedule9', section: 'अनुसूची-९', label: 'स्वास्थ्य (HMIS) तथा शिक्षा (IEMIS) मासिक प्रतिवेदन प्रदेश/संघीय समन्वय' },
  { id: 'sch9_bipad_sync', group: 'schedule9', section: 'अनुसूची-९', label: 'स्थानीय विपद् कोष र Bipad Portal पूर्वसूचना समन्वय' },
];

export const LgoaCompliancePage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { wardLabel } = useWardScope();
  const [activeTab, setActiveTab] = useState<'schedule8' | 'schedule9' | 'planning7' | 'checklist'>('schedule8');

  const { data, isLoading } = useQuery<LgoaComplianceResponse>({
    queryKey: ['lgoa-compliance-summary'],
    queryFn: () => api.get('/lgoa/compliance-summary'),
  });

  const checklistMut = useMutation({
    mutationFn: (updates: Record<string, boolean>) => api.post('/lgoa/checklist', { checklist: updates }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lgoa-compliance-summary'] });
    },
  });

  const metrics = data?.metrics;
  const checklist = data?.checklist || {};

  const schedule8Cards = [
    {
      section: 'दफा १२ (अनुसूची-८)',
      title: 'वडा समिति र ३६ सिफारिस सेवा',
      status: `${toNepaliDigits(metrics?.wardsCount || 0)} वडा सक्रिय`,
      desc: 'व्यक्तिगत घटना दर्ता, ३६ प्रकारका प्रमाणित/सिफारिस कार्य, र वडा-स्तर कार्यक्षेत्र व्यवस्थापन।',
      path: '/app/citizen-services',
      icon: <Building2 size={20} color="#0284c7" />,
      color: '#0284c7',
    },
    {
      section: 'दफा २४ र ६७–७१',
      title: '७-चरण योजना र बजेट प्रक्रिया',
      status: `${toNepaliDigits(metrics?.totalProjects || 0)} कुल योजना (${toNepaliDigits(metrics?.wardLevelProjects || 0)} वडास्तरीय)`,
      desc: 'बस्ती तहको मागदेखि वडा प्राथमिकरण र असार १० भित्र सभामा बजेट पेश समयसीमा अनुगमन।',
      path: '/app/projects',
      icon: <Layers size={20} color="#7c3aed" />,
      color: '#7c3aed',
    },
    {
      section: 'दफा ४६–५३',
      title: 'न्यायिक समिति र मेलमिलाप',
      status: `${toNepaliDigits(metrics?.judicialCasesCount || 0)} विवाद अभिलेख`,
      desc: 'दफा ४७(१) अन्तर्गत १३ विषय निरुपण र दफा ४७(२) अन्तर्गत ११ विषयको वडागत मेलमिलाप।',
      path: '/app/judicial',
      icon: <Scale size={20} color="#dc2626" />,
      color: '#dc2626',
    },
    {
      section: 'दफा ५५–६७ र ७७',
      title: 'स्थानीय कर, राजस्व र आन्तरिक लेखापरीक्षण',
      status: 'e-Tax तथा SuTRA अनुकूल',
      desc: 'सम्पत्ति, भूमि, बहाल र व्यवसाय कर तथा राजस्व परामर्श र बेरुजु फर्स्यौट ट्र्याकिङ।',
      path: '/app/revenue',
      icon: <TrendingUp size={20} color="#d97706" />,
      color: '#d97706',
    },
    {
      section: 'दफा ७८ र १०२',
      title: 'सार्वजनिक सुनुवाइ र स्थानीय राजपत्र',
      status: 'चौमासिक सुशासन ट्र्याक',
      desc: 'सामाजिक परीक्षण, सार्वजनिक सुनुवाइ, र नगर/गाउँ सभाबाट पारित ऐन/कार्यविधि राजपत्र प्रकाशन।',
      path: '/app/social-audit',
      icon: <ShieldCheck size={20} color="#059669" />,
      color: '#059669',
    },
    {
      section: 'अन्तर-निकाय समन्वय (दफा ७३)',
      title: 'पालिका ↔ वडा / स्वास्थ्य चौकी परिपत्र',
      status: `${toNepaliDigits(metrics?.circularsCount || 0)} परिपत्र • ${toNepaliDigits(metrics?.circularCompliancePercent || 100)}% पठन दर`,
      desc: `${toNepaliDigits(metrics?.subordinateUnitsCount || 0)} अधीनस्थ एकाइमा स्वचालित चलानी, Read-Receipt र जवाफ ट्र्याक।`,
      path: '/app/circulars',
      icon: <Send size={20} color="#003893" />,
      color: '#003893',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #0369a1 100%)',
          borderRadius: '14px',
          padding: '1.35rem 1.5rem',
          color: '#ffffff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
            <span style={{ backgroundColor: 'rgba(255,255,255,0.16)', padding: '2px 9px', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 700 }}>
              संविधान अनुसूची-८ (एकल) र अनुसूची-९ (साझा)
            </span>
            {wardLabel && (
              <span style={{ backgroundColor: '#fde047', color: '#0f172a', padding: '2px 9px', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 800 }}>
                {wardLabel}
              </span>
            )}
          </div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#ffffff' }}>
            स्थानीय सरकार सञ्चालन ऐन, २०७४ — अधिकार तथा कम्प्लायन्स म्याट्रिक्स
          </h1>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: '#cbd5e1' }}>
            एकल अधिकारका २२ क्षेत्र, साझा अधिकारका १५ क्षेत्र, ७-चरण योजना प्रक्रिया र अन्तर-सरकारी अनुदान समन्वयको प्रत्यक्ष अनुगमन।
          </p>
        </div>

        <div style={{ backgroundColor: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: '12px', padding: '0.75rem 1.15rem', textAlign: 'center', minWidth: '170px' }}>
          <div style={{ fontSize: '0.73rem', color: '#bfdbfe', fontWeight: 700 }}>वैधानिक तयारी सूचक</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#fde047' }}>
            {isLoading ? '...' : `${toNepaliDigits(data?.readinessScore || 0)}%`}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#e2e8f0' }}>
            {toNepaliDigits(data?.completedMilestones || 0)}/{toNepaliDigits(data?.totalMilestones || 15)} माइलस्टोन सम्पन्न
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.6rem' }}>
        {[
          { id: 'schedule8', label: 'अनुसूची-८ (एकल अधिकार)' },
          { id: 'schedule9', label: 'अनुसूची-९ (साझा अधिकार व समन्वय)' },
          { id: 'planning7', label: 'दफा २४: ७-चरण योजना तर्जुमा' },
          { id: 'checklist', label: 'वैधानिक कम्प्लायन्स चेकलिस्ट' },
        ].map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              style={{
                padding: '0.72rem 0.9rem',
                borderRadius: '10px',
                border: active ? '1.5px solid #003893' : '1px solid #cbd5e1',
                backgroundColor: active ? '#003893' : '#ffffff',
                color: active ? '#ffffff' : '#1e293b',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SCHEDULE 8 */}
      {activeTab === 'schedule8' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '0.9rem' }}>
          {schedule8Cards.map((c) => (
            <div key={c.title} className="dt-card" style={{ padding: '1rem', borderTop: `4px solid ${c.color}`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 800, color: c.color, backgroundColor: `${c.color}15`, padding: '2px 8px', borderRadius: '999px' }}>{c.section}</span>
                  {c.icon}
                </div>
                <h3 style={{ margin: '0 0 0.35rem', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{c.title}</h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569', lineHeight: 1.5 }}>{c.desc}</p>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.6rem', borderTop: '1px dashed #e2e8f0' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: c.color }}>{c.status}</span>
                <button
                  type="button"
                  onClick={() => navigate(c.path)}
                  style={{ background: 'none', border: 'none', color: '#003893', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                >
                  मोड्युल खोल्नुहोस् <ExternalLink size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: SCHEDULE 9 */}
      {activeTab === 'schedule9' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="dt-card" style={{ padding: '1rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem', fontWeight: 800, color: '#003893' }}>
              तीन तहको सरकार अनुदान र आयोजना दोहोरोपन-मुक्त वर्गीकरण (Budget Source De-duplication)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
              <div style={{ backgroundColor: '#f8fafc', padding: '0.85rem', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700 }}>पालिका आन्तरिक / राजश्व बाँडफाँट</div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a' }}>{toNepaliDigits(metrics?.internalProjects || 0)} योजना</div>
              </div>
              <div style={{ backgroundColor: '#eff6ff', padding: '0.85rem', borderRadius: '10px', border: '1px solid #93c5fd' }}>
                <div style={{ fontSize: '0.75rem', color: '#1d4ed8', fontWeight: 700 }}>संघ/प्रदेश सशर्त अनुदान</div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#1e40af' }}>{toNepaliDigits(metrics?.conditionalGrantProjects || 0)} योजना</div>
              </div>
              <div style={{ backgroundColor: '#ecfdf5', padding: '0.85rem', borderRadius: '10px', border: '1px solid #6ee7b7' }}>
                <div style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 700 }}>समपूरक अनुदान (Matching)</div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#065f46' }}>{toNepaliDigits(metrics?.matchingGrantProjects || 0)} योजना</div>
              </div>
              <div style={{ backgroundColor: '#fffbeb', padding: '0.85rem', borderRadius: '10px', border: '1px solid #fcd34d' }}>
                <div style={{ fontSize: '0.75rem', color: '#b45309', fontWeight: 700 }}>विशेष अनुदान (Special)</div>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#92400e' }}>{toNepaliDigits(metrics?.specialGrantProjects || 0)} योजना</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem' }}>
            <div className="dt-card" style={{ padding: '1rem', borderLeft: '4px solid #16a34a' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, color: '#15803d', marginBottom: '0.35rem' }}>
                <Trees size={18} /> खानी तथा नदीजन्य रोयल्टी (६०/४० बाँडफाँट)
              </div>
              <p style={{ fontSize: '0.8rem', color: '#475569', margin: '0 0 0.6rem' }}>
                संविधान अनुसूची-९ बमोजिम नदीजन्य पदार्थ ठेक्का रोयल्टीको ६०% पालिका र ४०% प्रदेश संचित कोष बाँडफाँट।
              </p>
              <button type="button" onClick={() => navigate('/app/environment')} style={{ color: '#15803d', background: 'none', border: 'none', fontWeight: 800, cursor: 'pointer', padding: 0 }}>
                वातावरण र खानी लेजर हेर्नुहोस् →
              </button>
            </div>

            <div className="dt-card" style={{ padding: '1rem', borderLeft: '4px solid #dc2626' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, color: '#b91c1c', marginBottom: '0.35rem' }}>
                <HeartPulse size={18} /> स्वास्थ्य (HMIS) समन्वय: {toNepaliDigits(metrics?.healthFacilitiesCount || 0)} संस्था
              </div>
              <p style={{ fontSize: '0.8rem', color: '#475569', margin: '0 0 0.6rem' }}>
                आधारभूत स्वास्थ्य, खोप तथा मातृशिशु प्रतिवेदन प्रदेश स्वास्थ्य निर्देशनालय र HMIS सँग सिङ्क।
              </p>
              <button type="button" onClick={() => navigate('/app/health')} style={{ color: '#b91c1c', background: 'none', border: 'none', fontWeight: 800, cursor: 'pointer', padding: 0 }}>
                स्वास्थ्य पोर्टल खोल्नुहोस् →
              </button>
            </div>

            <div className="dt-card" style={{ padding: '1rem', borderLeft: '4px solid #0284c7' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, color: '#0369a1', marginBottom: '0.35rem' }}>
                <GraduationCap size={18} /> शिक्षा (IEMIS) र सहकारी ({toNepaliDigits(metrics?.schoolsCount || 0)} विद्यालय)
              </div>
              <p style={{ fontSize: '0.8rem', color: '#475569', margin: '0 0 0.6rem' }}>
                सामुदायिक विद्यालय छात्रवृत्ति तथा {toNepaliDigits(metrics?.cooperativesCount || 0)} सहकारी (COPOMIS) समन्वय।
              </p>
              <button type="button" onClick={() => navigate('/app/education')} style={{ color: '#0369a1', background: 'none', border: 'none', fontWeight: 800, cursor: 'pointer', padding: 0 }}>
                शिक्षा पोर्टल खोल्नुहोस् →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: 7-STEP PLANNING */}
      {activeTab === 'planning7' && (
        <div className="dt-card" style={{ padding: '1.1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h3 style={{ margin: 0, fontWeight: 800, color: '#003893' }}>ऐनको दफा २४ र ७१ बमोजिम ७-चरण योजना तर्जुमा ट्र्याकर</h3>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>बस्ती तहको सहभागितादेखि असार १० को बजेट पेश र कार्यान्वयन सम्मको कानुनी समयरेखा</div>
            </div>
            <button type="button" onClick={() => navigate('/app/projects')} style={{ backgroundColor: '#003893', color: '#fff', border: 'none', borderRadius: '7px', padding: '0.45rem 0.9rem', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
              योजना तथा आयोजना चक्र खोल्नुहोस् →
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.75rem' }}>
            {SEVEN_PLANNING_STEPS.map((st) => (
              <div key={st.step} style={{ border: '1px solid #dbe4f0', borderRadius: '10px', padding: '0.85rem', backgroundColor: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <span style={{ backgroundColor: '#003893', color: '#fff', fontWeight: 800, fontSize: '0.74rem', padding: '2px 8px', borderRadius: '999px' }}>चरण {st.step}</span>
                  <span style={{ fontSize: '0.71rem', color: '#b45309', fontWeight: 700 }}>{st.deadline}</span>
                </div>
                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a', marginBottom: '0.25rem' }}>{st.title}</div>
                <div style={{ fontSize: '0.77rem', color: '#475569' }}>{st.detail}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: INTERACTIVE CHECKLIST */}
      {activeTab === 'checklist' && (
        <div className="dt-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <h3 style={{ margin: '0 0 0.4rem', fontWeight: 800, color: '#003893' }}>वैधानिक माइलस्टोन कम्प्लायन्स चेकलिस्ट (क्लिक गरी अद्यावधिक गर्नुहोस्)</h3>
          {CHECKLIST_METADATA.map((item) => {
            const done = Boolean(checklist[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => checklistMut.mutate({ [item.id]: !done })}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  padding: '0.68rem 0.85rem',
                  borderRadius: '8px',
                  border: done ? '1px solid #86efac' : '1px solid #e2e8f0',
                  backgroundColor: done ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  {done ? <CheckCircle2 size={18} color="#16a34a" /> : <Circle size={18} color="#94a3b8" />}
                  <span style={{ fontWeight: 800, fontSize: '0.76rem', color: '#003893', minWidth: '82px' }}>{item.section}</span>
                  <span style={{ fontWeight: 600, fontSize: '0.84rem', color: '#0f172a' }}>{item.label}</span>
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: done ? '#15803d' : '#b45309' }}>
                  {done ? 'सम्पन्न' : 'बाँकी'}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LgoaCompliancePage;

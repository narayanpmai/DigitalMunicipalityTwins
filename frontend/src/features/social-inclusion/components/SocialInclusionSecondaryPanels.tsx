import React from 'react';
import { Smile, Accessibility, Coins, Users } from 'lucide-react';
import type { SocialInclusionCategory, SocialInclusionStats } from '../../../types/social-inclusion';
import { toNepaliNumber } from '../socialInclusionUtils';

interface SocialInclusionSecondaryPanelsProps {
  activeTab: Exclude<SocialInclusionCategory, 'women_children'>;
  stats?: SocialInclusionStats;
  disabilityFilter: string;
  setDisabilityFilter: (v: string) => void;
}

export const SocialInclusionSecondaryPanels: React.FC<SocialInclusionSecondaryPanelsProps> = ({
  activeTab,
  stats,
  disabilityFilter,
  setDisabilityFilter,
}) => {
  return (
    <>
      {activeTab === 'senior' && (
        <div className="dt-card" style={{ padding: '1.3rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Smile size={20} color="#2563eb" />
            <span>ज्येष्ठ नागरिक सामाजिक सुरक्षा, स्वास्थ्य परामर्श तथा सम्मान कार्यक्रम</span>
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div style={{ padding: '1.1rem', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>सामाजिक सुरक्षा भत्ता लाभान्वित</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#2563eb', margin: '0.3rem 0' }}>१,६८० जना</div>
              <div style={{ fontSize: '0.75rem', color: '#166534', fontWeight: 600 }}>प्रत्येक त्रैमासिकमा कुमारी बैंक खातामै सिधै भुक्तानी</div>
            </div>

            <div style={{ padding: '1.1rem', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>घरदैलो स्वास्थ्य परीक्षण</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#10b981', margin: '0.3rem 0' }}>मासिक सेवा</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>वडा स्वास्थ्यकर्मीद्वारा रक्तचाप, सुगर र दमको औषधि घरमै</div>
            </div>

            <div style={{ padding: '1.1rem', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>वार्षिक ज्येष्ठ नागरिक तीर्थयात्रा</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f59e0b', margin: '0.3rem 0' }}>१६० जना</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>देवघाट, पशुपतिनाथ तथा मुक्तिनाथ दर्शन पालिका अनुदान</div>
            </div>

            <div style={{ padding: '1.1rem', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>८० वर्ष माथिका सम्मान</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#7c3aed', margin: '0.3rem 0' }}>२४५ जना</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>न्यानो कम्बल, थर्मस र पौष्टिक आहार सहित घरदैलो सम्मान</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'disability' && (
        <div className="dt-card" style={{ padding: '1.3rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Accessibility size={20} color="#16a34a" />
              <span>अपाङ्गता परिचयपत्र वर्गीकरण तथा सहायक सामग्री (क्लिक गरी फिल्टर गर्नुहोस्)</span>
            </h3>
            {disabilityFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setDisabilityFilter('all')}
                style={{
                  fontSize: '0.74rem',
                  padding: '3px 8px',
                  borderRadius: '5px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#475569',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                सबै वर्ग देखाउनुहोस् (Reset)
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div
              onClick={() => setDisabilityFilter(disabilityFilter === 'ka' ? 'all' : 'ka')}
              style={{
                padding: '1.1rem',
                borderRadius: '12px',
                backgroundColor: disabilityFilter === 'ka' ? '#fee2e2' : '#fef2f2',
                border: disabilityFilter === 'ka' ? '2.5px solid #dc2626' : '1px solid #fecaca',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#991b1b' }}>'क' वर्ग (रातो कार्ड)</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#b91c1c', margin: '0.25rem 0' }}>
                {toNepaliNumber(stats?.disabilityBreakdown?.ka_red || 42)} जना
              </div>
              <div style={{ fontSize: '0.74rem', color: '#7f1d1d', fontWeight: 600 }}>पूर्ण अशक्त (मासिक रु. ३,९९० भत्ता)</div>
            </div>

            <div
              onClick={() => setDisabilityFilter(disabilityFilter === 'kha' ? 'all' : 'kha')}
              style={{
                padding: '1.1rem',
                borderRadius: '12px',
                backgroundColor: disabilityFilter === 'kha' ? '#dbeafe' : '#eff6ff',
                border: disabilityFilter === 'kha' ? '2.5px solid #2563eb' : '1px solid #bfdbfe',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#1e40af' }}>'ख' वर्ग (नीलो कार्ड)</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1d4ed8', margin: '0.25rem 0' }}>
                {toNepaliNumber(stats?.disabilityBreakdown?.kha_blue || 98)} जना
              </div>
              <div style={{ fontSize: '0.74rem', color: '#1e3a8a', fontWeight: 600 }}>अति अशक्त (मासिक रु. २,१२८ भत्ता)</div>
            </div>

            <div
              onClick={() => setDisabilityFilter(disabilityFilter === 'ga' ? 'all' : 'ga')}
              style={{
                padding: '1.1rem',
                borderRadius: '12px',
                backgroundColor: disabilityFilter === 'ga' ? '#fef08a' : '#fefce8',
                border: disabilityFilter === 'ga' ? '2.5px solid #ca8a04' : '1px solid #fef08a',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#854d0e' }}>'ग' वर्ग (पहेँलो कार्ड)</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#a16207', margin: '0.25rem 0' }}>
                {toNepaliNumber(stats?.disabilityBreakdown?.ga_yellow || 125)} जना
              </div>
              <div style={{ fontSize: '0.74rem', color: '#713f12', fontWeight: 600 }}>मध्यम अपाङ्गता (सहुलियत तथा सीप तालिम)</div>
            </div>

            <div
              onClick={() => setDisabilityFilter(disabilityFilter === 'gha' ? 'all' : 'gha')}
              style={{
                padding: '1.1rem',
                borderRadius: '12px',
                backgroundColor: disabilityFilter === 'gha' ? '#e2e8f0' : '#f8fafc',
                border: disabilityFilter === 'gha' ? '2.5px solid #475569' : '1px solid #e2e8f0',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569' }}>'घ' वर्ग (सेतो कार्ड)</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#334155', margin: '0.25rem 0' }}>
                {toNepaliNumber(stats?.disabilityBreakdown?.gha_white || 80)} जना
              </div>
              <div style={{ fontSize: '0.74rem', color: '#475569', fontWeight: 600 }}>सामान्य अपाङ्गता (सहुलियत परिचयपत्र)</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'economic' && (
        <div className="dt-card" style={{ padding: '1.3rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.75rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Coins size={20} color="#d97706" />
            <span>आर्थिक विकास, विपन्न वर्ग उत्थान तथा १०० दिने न्यूनतम रोजगारी</span>
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0 0 1rem 0' }}>
            प्रधानमन्त्री रोजगार कार्यक्रम (PMEP) तथा पालिका युवा स्वरोजगार कोष मार्फत विपन्न तथा सीमान्तकृत परिवारका लागि सीप र रोजगारी।
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            <div style={{ padding: '1rem', borderRadius: '10px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
              <div style={{ fontWeight: 700, color: '#166534', fontSize: '0.85rem' }}>१०० दिने न्यूनतम रोजगारी (PMEP)</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#15803d', margin: '0.3rem 0' }}>३२० जना श्रमिक</div>
              <div style={{ fontSize: '0.75rem', color: '#166534' }}>सडक मर्मत, गोरेटो बाटो, पदमार्ग र कुलो निर्माणमा संलग्न (दैनिक रु. ६६८ ज्याला)</div>
            </div>

            <div style={{ padding: '1rem', borderRadius: '10px', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd' }}>
              <div style={{ fontWeight: 700, color: '#0369a1', fontSize: '0.85rem' }}>सहुलियतपूर्ण विनाधितो ऋण तथा अनुदान</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0284c7', margin: '0.3rem 0' }}>५५ उद्यमी परिवार</div>
              <div style={{ fontSize: '0.75rem', color: '#0369a1' }}>स्थानीय सहकारी मार्फत बाख्रापालन, किबी खेती तथा होमस्टे सञ्चालन</div>
            </div>

            <div style={{ padding: '1rem', borderRadius: '10px', backgroundColor: '#fffbeb', border: '1px solid #fde68a' }}>
              <div style={{ fontWeight: 700, color: '#b45309', fontSize: '0.85rem' }}>युवा स्वरोजगार प्राविधिक तालिम</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#d97706', margin: '0.3rem 0' }}>८५ जना</div>
              <div style={{ fontSize: '0.75rem', color: '#b45309' }}>प्लम्बिङ, हाउस वायरिङ, मोबाइल मर्मत र कुक तालिम सम्पन्न</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'marginalized' && (
        <div className="dt-card" style={{ padding: '1.3rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.75rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={20} color="#7c3aed" />
            <span>दलित, आदिवासी जनजाति (ह्योल्मो/तामाङ) तथा सीमान्तकृत समुदाय उत्थान</span>
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0 0 1rem 0' }}>
            पाँचपोखरीको मौलिक ह्योल्मो तथा तामाङ कला संस्कृति संरक्षण, दलित समुदायको परम्परागत आरन पेशा आधुनिकीकरण र उच्च शिक्षा छात्रवृत्ति।
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            <div style={{ padding: '1rem', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe' }}>
              <div style={{ fontWeight: 700, color: '#6d28d9', fontSize: '0.85rem' }}>ह्योल्मो/तामाङ कला तथा भाषा लिपि</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#7c3aed', margin: '0.3rem 0' }}>२४०+ सहभागी</div>
              <div style={{ fontSize: '0.75rem', color: '#6d28d9' }}>मानेखर्क र बरुवामा सम्भोटा भाषा लिपि कक्षा, म्हाने नाच र परम्परागत वाद्यवादन संरक्षण</div>
            </div>

            <div style={{ padding: '1rem', borderRadius: '10px', backgroundColor: '#fef2f2', border: '1px solid #fecaca' }}>
              <div style={{ fontWeight: 700, color: '#991b1b', fontSize: '0.85rem' }}>परम्परागत आरन आधुनिकीकरण औजार</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#dc2626', margin: '0.3rem 0' }}>३८ दलित परिवार</div>
              <div style={{ fontSize: '0.75rem', color: '#991b1b' }}>इलेक्ट्रिक ब्लोअर, ग्राइन्डर, ड्रिल मेसिन र सुरक्षा चश्मा निःशुल्क वितरण</div>
            </div>

            <div style={{ padding: '1rem', borderRadius: '10px', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0' }}>
              <div style={{ fontWeight: 700, color: '#047857', fontSize: '0.85rem' }}>उच्च शिक्षा दलित/सीमान्तकृत छात्रवृत्ति</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#059669', margin: '0.3rem 0' }}>५२ जना छात्रछात्रा</div>
              <div style={{ fontSize: '0.75rem', color: '#047857' }}>कक्षा ११ र १२ तथा प्राविधिक धारमा वार्षिक रु. १०,००० का दरले छात्रवृत्ति</div>
            </div>
          </div>
        </div>
      )}

    </>
  );
};

export default SocialInclusionSecondaryPanels;

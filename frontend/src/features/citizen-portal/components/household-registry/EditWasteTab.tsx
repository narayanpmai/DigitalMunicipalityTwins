import React from 'react';
import { Banknote, ChevronLeft, Leaf, RefreshCw } from 'lucide-react';
import { type HouseholdRecord } from '../../../../api/demographics';

interface EditWasteTabProps {
  editingHouse: HouseholdRecord;
  setEditingHouse: React.Dispatch<React.SetStateAction<HouseholdRecord>>;
  onPrevTab: () => void;
}

export const EditWasteTab: React.FC<EditWasteTabProps> = ({
  editingHouse,
  setEditingHouse,
  onPrevTab,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', animation: 'fadeIn 0.2s ease' }}>
      {/* Clean for Cash Green Wallet KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        <div style={{ backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '12px', border: '1px solid #16a34a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '0.82rem', color: '#4ade80', fontWeight: 600, marginBottom: '0.35rem' }}>Clean for Cash वालेट ब्यालेन्स</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ fontSize: '1.3rem', fontWeight: 900, color: '#22c55e' }}>रु.</span>
              <input
                type="number"
                min="0"
                value={editingHouse.meta?.walletBalance ?? 1250}
                onChange={(e) =>
                  setEditingHouse({
                    ...editingHouse,
                    meta: { ...(editingHouse.meta || {}), walletBalance: Number(e.target.value) || 0 },
                  })
                }
                style={{
                  width: '100px',
                  padding: '0.35rem 0.5rem',
                  backgroundColor: '#2460B9',
                  border: '1px solid #16a34a',
                  borderRadius: '6px',
                  color: '#22c55e',
                  fontSize: '1.3rem',
                  fontWeight: 900,
                }}
              />
            </div>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '0.35rem' }}>कर समायोजनमा प्रयोग गर्न सकिने</div>
          </div>
          <div style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', padding: '0.85rem', borderRadius: '50%' }}>
            <Banknote size={28} color="#4ade80" />
          </div>
        </div>

        <div style={{ backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '12px', border: '1px solid #3B76CC', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '0.82rem', color: '#38bdf8', fontWeight: 600, marginBottom: '0.35rem' }}>रिसाइकल फोहोर (यो वर्ष)</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <input
                type="number"
                min="0"
                value={editingHouse.meta?.recycledKg ?? 45}
                onChange={(e) =>
                  setEditingHouse({
                    ...editingHouse,
                    meta: { ...(editingHouse.meta || {}), recycledKg: Number(e.target.value) || 0 },
                  })
                }
                style={{
                  width: '80px',
                  padding: '0.35rem 0.5rem',
                  backgroundColor: '#2460B9',
                  border: '1px solid #0284c7',
                  borderRadius: '6px',
                  color: '#38bdf8',
                  fontSize: '1.3rem',
                  fontWeight: 900,
                }}
              />
              <span style={{ fontSize: '1rem', fontWeight: 700, color: '#cbd5e1' }}>केजी</span>
            </div>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '0.35rem' }}>प्लास्टिक, सिसा, फलाम र कागज</div>
          </div>
          <div style={{ backgroundColor: 'rgba(56, 189, 248, 0.1)', padding: '0.85rem', borderRadius: '50%' }}>
            <Leaf size={28} color="#38bdf8" />
          </div>
        </div>
      </div>

      {/* 1. स्रोतमा फोहोर वर्गीकरण */}
      <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#4ade80', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Leaf size={16} /> १. स्रोतमा फोहोर वर्गीकरण (Source Waste Segregation)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
              वर्गीकरण स्थिति (कुहिने र नकुहिने अलग गरिएको)
            </label>
            <select
              value={editingHouse.meta?.wasteSegregation || 'स्रोतमा वर्गीकरण गरिएको (कुहिने र नकुहिने अलग)'}
              onChange={(e) =>
                setEditingHouse({
                  ...editingHouse,
                  meta: { ...(editingHouse.meta || {}), wasteSegregation: e.target.value },
                })
              }
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            >
              <option value="स्रोतमा वर्गीकरण गरिएको (कुहिने र नकुहिने अलग)">स्रोतमा वर्गीकरण गरिएको (कुहिने र नकुहिने अलग)</option>
              <option value="आंशिक वर्गीकरण (प्लास्टिक मात्र अलग)">आंशिक वर्गीकरण (प्लास्टिक मात्र अलग)</option>
              <option value="वर्गीकरण नगरिएको (मिश्रित फोहोर)">वर्गीकरण नगरिएको (मिश्रित फोहोर)</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
              घरधुरीमा छुट्याइने फोहोरका प्रकारहरू:
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {[
                'कुहिने (अर्गानिक/कम्पोस्ट)',
                'प्लास्टिक र पेट बोतल',
                'सिसा तथा काँच',
                'फलाम तथा धातु',
                'कागज तथा गत्ता',
                'ई-कचरा (इलेक्ट्रोनिक्स/ब्याट्री)',
              ].map((type) => {
                const currentTypes: string[] = editingHouse.meta?.wasteTypes || [
                  'कुहिने (अर्गानिक/कम्पोस्ट)',
                  'प्लास्टिक र पेट बोतल',
                  'सिसा तथा काँच',
                ];
                const isChecked = currentTypes.includes(type);
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      const updated = isChecked ? currentTypes.filter((t) => t !== type) : [...currentTypes, type];
                      setEditingHouse({
                        ...editingHouse,
                        meta: { ...(editingHouse.meta || {}), wasteTypes: updated },
                      });
                    }}
                    style={{
                      padding: '0.3rem 0.6rem',
                      borderRadius: '6px',
                      border: isChecked ? '1px solid #22c55e' : '1px solid #3B76CC',
                      backgroundColor: isChecked ? 'rgba(34, 197, 94, 0.15)' : '#2460B9',
                      color: isChecked ? '#4ade80' : '#cbd5e1',
                      cursor: 'pointer',
                      fontSize: '0.74rem',
                      fontWeight: isChecked ? 700 : 500,
                    }}
                  >
                    {isChecked ? '✓ ' : '+ '}{type}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 2. फोहोर संकलन सेवा र रुट */}
      <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#38bdf8', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <RefreshCw size={16} /> २. फोहोर संकलन सेवा, रुट र जैविक मल व्यवस्थापन
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
              फोहोर संकलन प्रणाली
            </label>
            <select
              value={editingHouse.meta?.wasteCollectionMethod || 'पालिकाको संकलन गाडी रुट (Door-to-door)'}
              onChange={(e) =>
                setEditingHouse({
                  ...editingHouse,
                  meta: { ...(editingHouse.meta || {}), wasteCollectionMethod: e.target.value },
                })
              }
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            >
              <option value="पालिकाको संकलन गाडी रुट (Door-to-door)">पालिकाको संकलन गाडी रुट (Door-to-door)</option>
              <option value="सामुदायिक फोहोर संकलन केन्द्र">सामुदायिक फोहोर संकलन केन्द्र</option>
              <option value="घरायसी कम्पोस्टिङ र खाल्डो">घरायसी कम्पोस्टिङ र खाल्डो</option>
              <option value="कुनै सेवा उपलब्ध छैन">कुनै सेवा उपलब्ध छैन</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
              संकलन तालिका / फ्रिक्वेन्सी
            </label>
            <select
              value={editingHouse.meta?.wasteCollectionFreq || 'हप्तामा २ पटक'}
              onChange={(e) =>
                setEditingHouse({
                  ...editingHouse,
                  meta: { ...(editingHouse.meta || {}), wasteCollectionFreq: e.target.value },
                })
              }
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            >
              <option value="दैनिक">दैनिक</option>
              <option value="हप्तामा २ पटक">हप्तामा २ पटक</option>
              <option value="हप्तामा १ पटक">हप्तामा १ पटक</option>
              <option value="पाक्षिक (१५ दिनमा)">पाक्षिक (१५ दिनमा)</option>
              <option value="अनियमित / सेवा नभएको">अनियमित / सेवा नभएको</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
              कम्पोस्ट बिनको उपलब्धता
            </label>
            <select
              value={editingHouse.meta?.hasCompostBin || 'छ (घरायसी कम्पोस्टिङ)'}
              onChange={(e) =>
                setEditingHouse({
                  ...editingHouse,
                  meta: { ...(editingHouse.meta || {}), hasCompostBin: e.target.value },
                })
              }
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            >
              <option value="छ (घरायसी कम्पोस्टिङ)">छ (घरायसी कम्पोस्टिङ)</option>
              <option value="छ (पालिका अनुदान प्राप्त)">छ (पालिका अनुदान प्राप्त)</option>
              <option value="छैन">छैन</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
              जैविक फोहोर व्यवस्थापन विधि
            </label>
            <select
              value={editingHouse.meta?.organicWasteTreatment || 'घरायसी कम्पोस्ट मल बनाउने'}
              onChange={(e) =>
                setEditingHouse({
                  ...editingHouse,
                  meta: { ...(editingHouse.meta || {}), organicWasteTreatment: e.target.value },
                })
              }
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            >
              <option value="घरायसी कम्पोस्ट मल बनाउने">घरायसी कम्पोस्ट मल बनाउने</option>
              <option value="गड्यौले मल (Vermicomposting)">गड्यौले मल (Vermicomposting)</option>
              <option value="बायोग्यास प्लान्टमा प्रयोग">बायोग्यास प्लान्टमा प्रयोग</option>
              <option value="पशु चौपायालाई खुवाउने">पशु चौपायालाई खुवाउने</option>
              <option value="गाडीमा दिने / खाल्डोमा हाल्ने">गाडीमा दिने / खाल्डोमा हाल्ने</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. Recent Pickups History Table */}
      <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#e2e8f0', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Clean for Cash पछिल्ला संकलन तथा ट्रान्जेक्सन विवरण</span>
          <span style={{ fontSize: '0.75rem', color: '#4ade80' }}>स्मार्ट डिजिटल संकलन प्रणाली</span>
        </div>
        <div className="dt-responsive-table-wrapper">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#2460B9', borderBottom: '1px solid #3B76CC', color: '#94a3b8', textAlign: 'left' }}>
                <th style={{ padding: '0.5rem 0.75rem' }}>मिति</th>
                <th style={{ padding: '0.5rem 0.75rem' }}>संकलक गाडी नं.</th>
                <th style={{ padding: '0.5rem 0.75rem' }}>फोहोर प्रकार / तौल</th>
                <th style={{ padding: '0.5rem 0.75rem', textAlign: 'right' }}>प्राप्त रकम (रू.)</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid #3B76CC' }}>
                <td style={{ padding: '0.5rem 0.75rem', color: '#cbd5e1' }}>२०८१/०६/०१</td>
                <td style={{ padding: '0.5rem 0.75rem', color: '#cbd5e1' }}>बा १ ग २५४३ (रुट ३)</td>
                <td style={{ padding: '0.5rem 0.75rem', color: '#cbd5e1' }}>प्लास्टिक (५ केजी)</td>
                <td style={{ padding: '0.5rem 0.75rem', textAlign: 'right', color: '#4ade80', fontWeight: 700 }}>+ रु. ७५</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #3B76CC' }}>
                <td style={{ padding: '0.5rem 0.75rem', color: '#cbd5e1' }}>२०८१/०५/१५</td>
                <td style={{ padding: '0.5rem 0.75rem', color: '#cbd5e1' }}>बा १ ग २५४३ (रुट ३)</td>
                <td style={{ padding: '0.5rem 0.75rem', color: '#cbd5e1' }}>फलाम तथा धातु (२ केजी)</td>
                <td style={{ padding: '0.5rem 0.75rem', textAlign: 'right', color: '#4ade80', fontWeight: 700 }}>+ रु. ५०</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Tab 4 Navigation Footer */}
      <div style={{ display: 'flex', justifyContent: 'flex-start', paddingTop: '0.5rem' }}>
        <button
          type="button"
          onClick={onPrevTab}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            backgroundColor: '#3B76CC',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            padding: '0.55rem 1.25rem',
            fontSize: '0.84rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <ChevronLeft size={16} />
          <span>अघिल्लो (३. कृषि, पशुधन र जीविकोपार्जन)</span>
        </button>
      </div>
    </div>
  );
};

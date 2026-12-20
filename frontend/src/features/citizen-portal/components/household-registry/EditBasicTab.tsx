import React from 'react';
import {
  Building2,
  ChevronRight,
  Crosshair,
  Droplet,
  Home,
  Move,
  ShieldCheck,
} from 'lucide-react';
import { type HouseholdRecord } from '../../../../api/demographics';
import { type HazardAssessmentInput } from './constants';
import { HazardAssessmentSection } from './HazardAssessmentSection';

interface EditBasicTabProps {
  editingHouse: HouseholdRecord;
  setEditingHouse: React.Dispatch<React.SetStateAction<HouseholdRecord>>;
  dynamicWards: { id: string; name: string }[];
  isWardScopedUser: boolean;
  onRelocateGps: (houseId: string) => void;
  onHazardChange: (field: keyof HazardAssessmentInput, val: any) => void;
  onNextTab: () => void;
}

export const EditBasicTab: React.FC<EditBasicTabProps> = ({
  editingHouse,
  setEditingHouse,
  dynamicWards,
  isWardScopedUser,
  onRelocateGps,
  onHazardChange,
  onNextTab,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', animation: 'fadeIn 0.2s ease' }}>
      {/* SECTION 1: प्रशासनिक तथा घरमूली विवरण */}
      <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#38bdf8', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Home size={16} /> १. प्रशासनिक तथा घरमूली पहिचान
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              घरधुरी नम्बर (Matrix House No) *
            </label>
            <input
              type="text"
              required
              value={editingHouse.matrixHouseNo || ''}
              onChange={(e) => setEditingHouse({ ...editingHouse, matrixHouseNo: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
                fontFamily: 'monospace',
                fontWeight: 600,
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#fbbf24', marginBottom: '0.25rem', fontWeight: 700 }}>
              साविकको घरधुरी नम्बर (Legacy House No.)
            </label>
            <input
              type="text"
              placeholder="उदा. साविक-०४, HS-१२"
              value={editingHouse.legacyHouseNo || ''}
              onChange={(e) => setEditingHouse({ ...editingHouse, legacyHouseNo: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1.5px solid #d97706',
                borderRadius: '6px',
                color: '#fbbf24',
                fontSize: '0.85rem',
                fontFamily: 'monospace',
                fontWeight: 700,
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              साविक गा.वि.स. तथा वडा नं.
            </label>
            <input
              type="text"
              placeholder="उदा. थाङपालधाप-४, भोताङ-२"
              value={editingHouse.formerVdc || ''}
              onChange={(e) => setEditingHouse({ ...editingHouse, formerVdc: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              वडा नम्बर (हाल) *
            </label>
            <select
              value={editingHouse.wardNumber || 1}
              disabled={isWardScopedUser}
              onChange={(e) => setEditingHouse({ ...editingHouse, wardNumber: Number(e.target.value) })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
                cursor: isWardScopedUser ? 'not-allowed' : 'pointer',
              }}
            >
              {dynamicWards.filter((w) => w.id !== 'all').map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              टोल / बस्तीको नाम *
            </label>
            <input
              type="text"
              required
              value={editingHouse.tole || ''}
              onChange={(e) => setEditingHouse({ ...editingHouse, tole: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              घरमूलीको नाम *
            </label>
            <input
              type="text"
              required
              value={editingHouse.householdName || ''}
              onChange={(e) => setEditingHouse({ ...editingHouse, householdName: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              घरमूलीको लिङ्ग *
            </label>
            <select
              value={editingHouse.headGender || 'male'}
              onChange={(e) => setEditingHouse({ ...editingHouse, headGender: e.target.value })}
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
              <option value="male">पुरुष (Male)</option>
              <option value="female">महिला (Female)</option>
              <option value="other">अन्य (Other)</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              सम्पर्क फोन नं. *
            </label>
            <input
              type="text"
              required
              value={editingHouse.contactPhone || ''}
              onChange={(e) => setEditingHouse({ ...editingHouse, contactPhone: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              नागरिकता / NID नम्बर
            </label>
            <input
              type="text"
              placeholder="उदा. २७-०१-७५-०२३४५"
              value={editingHouse.citizenshipNo || ''}
              onChange={(e) => setEditingHouse({ ...editingHouse, citizenshipNo: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              जाति / समुदाय (Ethnicity)
            </label>
            <select
              value={editingHouse.ethnicity || 'तामाङ (आदिवासी जनजाति)'}
              onChange={(e) => setEditingHouse({ ...editingHouse, ethnicity: e.target.value })}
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
              <option value="तामाङ (आदिवासी जनजाति)">तामाङ (आदिवासी जनजाति)</option>
              <option value="ह्योल्मो (आदिवासी जनजाति)">ह्योल्मो (आदिवासी जनजाति)</option>
              <option value="शेर्पा">शेर्पा</option>
              <option value="क्षेत्री">क्षेत्री</option>
              <option value="ब्राह्मण">ब्राह्मण</option>
              <option value="नेवार">नेवार</option>
              <option value="दलित (विश्वकर्मा/परियार/मिजार)">दलित (विश्वकर्मा/परियार/मिजार)</option>
              <option value="गुरुङ/मगर">गुरुङ/मगर</option>
              <option value="अन्य">अन्य</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              जग्गाको कित्ता नम्बर (Cadastral Parcel No)
            </label>
            <input
              type="text"
              placeholder="उदा. कित्ता नं. २३४"
              value={editingHouse.cadastralParcelNo || ''}
              onChange={(e) => setEditingHouse({ ...editingHouse, cadastralParcelNo: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              जग्गाको स्वामित्व (Land Ownership)
            </label>
            <select
              value={editingHouse.landOwnership || 'आफ्नो स्वामित्व (लालपुर्जा भएको)'}
              onChange={(e) => setEditingHouse({ ...editingHouse, landOwnership: e.target.value })}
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
              <option value="आफ्नो स्वामित्व (लालपुर्जा भएको)">आफ्नो स्वामित्व (लालपुर्जा भएको)</option>
              <option value="ऐलानी / पर्ती जग्गा">ऐलानी / पर्ती जग्गा</option>
              <option value="गुठी जग्गा">गुठी जग्गा</option>
              <option value="भाडा / लिजमा लिएको">भाडा / लिजमा लिएको</option>
              <option value="अन्य">अन्य</option>
            </select>
          </div>
        </div>
      </div>

      {/* SECTION 2: भौगोलिक अवस्थिति (GPS Coordinates) */}
      <div style={{ backgroundColor: '#19478C', border: '1px solid #0284c7', borderRadius: '10px', padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Crosshair size={16} /> २. भौगोलिक अवस्थिति (GPS Latitude & Longitude)
          </div>
          <button
            type="button"
            onClick={() => onRelocateGps(editingHouse.id)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              backgroundColor: '#0284c7',
              color: '#ffffff',
              border: 'none',
              padding: '0.4rem 0.8rem',
              borderRadius: '6px',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Move size={13} />
            <span>🗺️ नक्सामा तानेर सार्नुहोस् (Drag on Map)</span>
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              GPS Latitude (अक्षांश) *
            </label>
            <input
              type="number"
              step="0.000001"
              required
              value={editingHouse.gpsLat || ''}
              onChange={(e) => setEditingHouse({ ...editingHouse, gpsLat: parseFloat(e.target.value) || 0 })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
                fontFamily: 'monospace',
                fontWeight: 600,
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              GPS Longitude (देशान्तर) *
            </label>
            <input
              type="number"
              step="0.000001"
              required
              value={editingHouse.gpsLon || ''}
              onChange={(e) => setEditingHouse({ ...editingHouse, gpsLon: parseFloat(e.target.value) || 0 })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
                fontFamily: 'monospace',
                fontWeight: 600,
              }}
            />
          </div>
        </div>
        <small style={{ display: 'block', marginTop: '0.45rem', fontSize: '0.73rem', color: '#94a3b8' }}>
          💡 अक्षांश र देशान्तर म्यानुअल टाइप गर्न सक्नुहुन्छ वा माथिको <strong>"🗺️ नक्सामा तानेर सार्नुहोस्"</strong> बटन थिचेर नक्सामा मार्करलाई सिधै घिसारेर राख्न सक्नुहुन्छ।
        </small>
      </div>

      {/* SECTION 3: आवास संरचना, नक्सा पास र NBC भवन सुरक्षा */}
      <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#38bdf8', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Building2 size={16} /> ३. आवास संरचना, नक्सा पास र NBC भवन सुरक्षा
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              घरको संरचना प्रकार *
            </label>
            <select
              value={editingHouse.houseType || 'अर्ध-पक्की (जस्ता छाना)'}
              onChange={(e) => setEditingHouse({ ...editingHouse, houseType: e.target.value })}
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
              <option value="पक्की (ढलान/RCC)">पक्की (ढलान/RCC)</option>
              <option value="अर्ध-पक्की (जस्ता छाना)">अर्ध-पक्की (जस्ता छाना)</option>
              <option value="परम्परागत ढुङ्गा-माटो (काठ/स्लेट)">परम्परागत ढुङ्गा-माटो (काठ/स्लेट)</option>
              <option value="काठ तथा बाँसको संरचना">काठ तथा बाँसको संरचना</option>
              <option value="कच्ची / अस्थायी टहरा">कच्ची / अस्थायी टहरा</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              तल्ला संख्या (Storeys)
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={editingHouse.storeys || 1}
              onChange={(e) => setEditingHouse({ ...editingHouse, storeys: Number(e.target.value) || 1 })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              भवन निर्माण अनुमति / नक्सा पास
            </label>
            <select
              value={editingHouse.buildingPermitStatus || 'पालिकाबाट नक्सा पास भएको'}
              onChange={(e) => setEditingHouse({ ...editingHouse, buildingPermitStatus: e.target.value })}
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
              <option value="पालिकाबाट नक्सा पास भएको">पालिकाबाट नक्सा पास भएको</option>
              <option value="नक्सा पास नभएको / अभिलेखीकरण बाँकी">नक्सा पास नभएको / अभिलेखीकरण बाँकी</option>
              <option value="मापदण्ड विपरीत बनेको">मापदण्ड विपरीत बनेको</option>
              <option value="साविक गा.वि.स. कालको पुरानो भवन">साविक गा.वि.स. कालको पुरानो भवन</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              भूकम्प प्रतिरोधी पुनर्निर्माण स्थिति
            </label>
            <select
              value={editingHouse.reconstructionStatus || 'NRA भूकम्प प्रतिरोधी मापदण्ड'}
              onChange={(e) => setEditingHouse({ ...editingHouse, reconstructionStatus: e.target.value })}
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
              <option value="NRA भूकम्प प्रतिरोधी मापदण्ड">NRA भूकम्प प्रतिरोधी मापदण्ड</option>
              <option value="भूकम्प पूर्वको पुरानो संरचना">भूकम्प पूर्वको पुरानो संरचना</option>
              <option value="रेट्रोफिटिङ / प्रबलीकरण गरिएको">रेट्रोफिटिङ / प्रबलीकरण गरिएको</option>
              <option value="सामान्य मर्मत मात्र भएको">सामान्य मर्मत मात्र भएको</option>
            </select>
          </div>
        </div>
      </div>

      {/* SECTION 4: खानेपानी, सरसफाइ र स्वच्छ ऊर्जा (WASH & Clean Energy) */}
      <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#38bdf8', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Droplet size={16} /> ४. खानेपानी, सरसफाइ र स्वच्छ ऊर्जा (WASH & Clean Energy)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              खानेपानीको मुख्य स्रोत
            </label>
            <select
              value={editingHouse.drinkingWaterSource || 'धारा / पाइप प्रणाली (घर कम्पाउण्ड)'}
              onChange={(e) => setEditingHouse({ ...editingHouse, drinkingWaterSource: e.target.value })}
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
              <option value="धारा / पाइप प्रणाली (घर कम्पाउण्ड)">धारा / पाइप प्रणाली (घर कम्पाउण्ड)</option>
              <option value="सार्वजनिक धारा / पँधेरो">सार्वजनिक धारा / पँधेरो</option>
              <option value="मूल / इनार / कुवा">मूल / इनार / कुवा</option>
              <option value="नदी / खोला">नदी / खोला</option>
              <option value="जार / बोतलको पानी">जार / बोतलको पानी</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              पानी शुद्धीकरण विधि
            </label>
            <select
              value={editingHouse.waterPurification || 'उमाल्ने / फिल्टर गर्ने'}
              onChange={(e) => setEditingHouse({ ...editingHouse, waterPurification: e.target.value })}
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
              <option value="उमाल्ने / फिल्टर गर्ने">उमाल्ने / फिल्टर गर्ने</option>
              <option value="क्लोरिन / पियूष प्रयोग गर्ने">क्लोरिन / पियूष प्रयोग गर्ने</option>
              <option value="सोडिस / घाममा राख्ने">सोडिस / घाममा राख्ने</option>
              <option value="सिधै पिउने (कुनै शुद्धीकरण नगर्ने)">सिधै पिउने (कुनै शुद्धीकरण नगर्ने)</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              शौचालय सुविधा
            </label>
            <select
              value={editingHouse.toiletType || 'फ्लश सहितको सुरक्षित चर्पी'}
              onChange={(e) => setEditingHouse({ ...editingHouse, toiletType: e.target.value })}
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
              <option value="फ्लश सहितको सुरक्षित चर्पी">फ्लश सहितको सुरक्षित चर्पी</option>
              <option value="सामान्य खाल्डे चर्पी">सामान्य खाल्डे चर्पी</option>
              <option value="सार्वजनिक / साझा चर्पी">सार्वजनिक / साझा चर्पी</option>
              <option value="शौचालय नभएको">शौचालय नभएको</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              खाना पकाउने इन्धन
            </label>
            <select
              value={editingHouse.cookingFuel || 'एलपीजी ग्यास (LPG)'}
              onChange={(e) => setEditingHouse({ ...editingHouse, cookingFuel: e.target.value })}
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
              <option value="एलपीजी ग्यास (LPG)">एलपीजी ग्यास (LPG)</option>
              <option value="दाउरा / काठ">दाउरा / काठ</option>
              <option value="बिजुली (इन्डक्सन / हीटर)">बिजुली (इन्डक्सन / हीटर)</option>
              <option value="बायोग्यास">बायोग्यास</option>
              <option value="अन्य">अन्य</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              उर्जा / बिजुलीको मुख्य स्रोत
            </label>
            <select
              value={editingHouse.electricitySource || 'केन्द्रीय प्रसारण लाइन (NEA)'}
              onChange={(e) => setEditingHouse({ ...editingHouse, electricitySource: e.target.value })}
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
              <option value="केन्द्रीय प्रसारण लाइन (NEA)">केन्द्रीय प्रसारण लाइन (NEA)</option>
              <option value="स्थानीय लघु जलविद्युत">स्थानीय लघु जलविद्युत</option>
              <option value="सौर्य ऊर्जा (Solar Home System)">सौर्य ऊर्जा (Solar Home System)</option>
              <option value="बिजुली नपुगेको">बिजुली नपुगेको</option>
            </select>
          </div>
        </div>
      </div>

      {/* SECTION 5: विपद् संवेदनशीलता तथा जोखिम मूल्यांकन */}
      <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#fbbf24', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <ShieldCheck size={16} /> ५. विपद् संवेदनशीलता तथा जोखिम मूल्यांकन
        </div>
        <HazardAssessmentSection
          riverName={editingHouse.meta?.riverName || ''}
          riverDistance={editingHouse.meta?.riverDistance || (editingHouse.riskLevel === 'medium' ? '30_100' : 'gt250')}
          slopeType={editingHouse.meta?.slopeType || (editingHouse.riskLevel === 'high' ? 'steep' : 'flat')}
          hasActiveLandslide={Boolean(editingHouse.meta?.hasActiveLandslide)}
          hasGroundCrack={Boolean(editingHouse.meta?.hasGroundCrack)}
          hasLandslideHistory={Boolean(editingHouse.meta?.hasLandslideHistory)}
          hasFloodHistory={Boolean(editingHouse.meta?.hasFloodHistory)}
          hasRiverProtection={Boolean(editingHouse.meta?.hasRiverProtection)}
          riskLevel={editingHouse.riskLevel || 'low'}
          riskScore={editingHouse.riskScore || (editingHouse.riskLevel === 'high' ? 85 : editingHouse.riskLevel === 'medium' ? 55 : 10)}
          riskDetails={editingHouse.riskDetails || 'सामान्य तथा सुरक्षित बस्ती क्षेत्र (Safe Terrain)'}
          onChange={onHazardChange}
          onRiskLevelChange={(level) => setEditingHouse({ ...editingHouse, riskLevel: level })}
          onRiskDetailsChange={(details) => setEditingHouse({ ...editingHouse, riskDetails: details })}
        />
        <div style={{ marginTop: '0.85rem', borderTop: '1px dashed #3B76CC', paddingTop: '0.75rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#fbbf24', marginBottom: '0.25rem' }}>
              🏃 सुरक्षित आश्रयस्थल (Evacuation Shelter) सम्म पुग्ने समय (मिनेट)
            </label>
            <input
              type="number"
              min={1}
              max={180}
              value={editingHouse.safeShelterDistanceMins || 15}
              onChange={(e) => setEditingHouse({ ...editingHouse, safeShelterDistanceMins: Number(e.target.value) || 15 })}
              style={{
                width: '100%',
                padding: '0.5rem',
                backgroundColor: '#2460B9',
                border: '1px solid #5B8EE0',
                borderRadius: '6px',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            />
            <small style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
              बाढी वा पहिरो आउँदा नजिकको सुरक्षित सामुदायिक भवन वा खुला चौरसम्म पुग्न लाग्ने पैदल समय
            </small>
          </div>
        </div>
      </div>

      {/* Tab 1 Navigation Footer */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.5rem' }}>
        <button
          type="button"
          onClick={onNextTab}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            backgroundColor: '#0284c7',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            padding: '0.55rem 1.25rem',
            fontSize: '0.84rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 4px 10px rgba(2, 132, 199, 0.3)',
          }}
        >
          <span>अर्को ट्याब (२. परिवार विवरण)</span>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

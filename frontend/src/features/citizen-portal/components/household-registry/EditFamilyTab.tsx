import React from 'react';
import { ChevronLeft, ChevronRight, Trash2, UserPlus, Users } from 'lucide-react';
import { type HouseholdRecord } from '../../../../api/demographics';

interface EditFamilyTabProps {
  editingHouse: HouseholdRecord;
  setEditingHouse: React.Dispatch<React.SetStateAction<HouseholdRecord>>;
  onAddMember: () => void;
  onMemberChange: (idx: number, field: string, value: any) => void;
  onRemoveMember: (idx: number) => void;
  onPrevTab: () => void;
  onNextTab: () => void;
}

export const EditFamilyTab: React.FC<EditFamilyTabProps> = ({
  editingHouse,
  setEditingHouse,
  onAddMember,
  onMemberChange,
  onRemoveMember,
  onPrevTab,
  onNextTab,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', animation: 'fadeIn 0.2s ease' }}>
      <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#a78bfa', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Users size={16} /> सामाजिक सुरक्षा तथा लक्षित वर्ग सूचकहरू
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem', marginBottom: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              कुल परिवार संख्या *
            </label>
            <input
              type="number"
              min={1}
              value={editingHouse.familySize || 4}
              onChange={(e) => setEditingHouse({ ...editingHouse, familySize: Number(e.target.value) || 1 })}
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
              अपाङ्गता भएका सदस्य संख्या
            </label>
            <input
              type="number"
              min={0}
              max={20}
              value={editingHouse.disabilityCount ?? 0}
              onChange={(e) => setEditingHouse({ ...editingHouse, disabilityCount: Number(e.target.value) || 0 })}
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
              अपाङ्गता परिचयपत्र वर्ग
            </label>
            <select
              value={editingHouse.disabilityCardType || 'छैन'}
              onChange={(e) => setEditingHouse({ ...editingHouse, disabilityCardType: e.target.value })}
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
              <option value="छैन">छैन</option>
              <option value="'क' वर्ग (रातो कार्ड - पूर्ण अशक्त)">'क' वर्ग (रातो कार्ड - पूर्ण अशक्त)</option>
              <option value="'ख' वर्ग (नीलो कार्ड - अति अशक्त)">'ख' वर्ग (नीलो कार्ड - अति अशक्त)</option>
              <option value="'ग' वर्ग (पहेंलो कार्ड - मध्यम)">'ग' वर्ग (पहेंलो कार्ड - मध्यम)</option>
              <option value="'घ' वर्ग (सेतो कार्ड - सामान्य)">'घ' वर्ग (सेतो कार्ड - सामान्य)</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              सामाजिक सुरक्षा भत्ता प्राप्तकर्ता
            </label>
            <input
              type="number"
              min={0}
              max={20}
              value={editingHouse.socialSecurityCount ?? 0}
              onChange={(e) => setEditingHouse({ ...editingHouse, socialSecurityCount: Number(e.target.value) || 0 })}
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
              वैदेशिक रोजगारीमा रहेका सदस्य
            </label>
            <input
              type="number"
              min={0}
              max={10}
              value={editingHouse.foreignMigrantsCount ?? 0}
              onChange={(e) => setEditingHouse({ ...editingHouse, foreignMigrantsCount: Number(e.target.value) || 0 })}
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
        </div>

        {/* Edit Form Dynamic Family Members Table */}
        <div
          style={{
            borderTop: '1px dashed #3B76CC',
            paddingTop: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', color: '#cbd5e1', fontWeight: 700 }}>
              परिवार सदस्यहरूको नामावली ({(editingHouse.familyMembers || []).length} सदस्य प्रविष्ट)
            </span>
            <button
              type="button"
              onClick={onAddMember}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                backgroundColor: '#059669',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                padding: '0.35rem 0.85rem',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <UserPlus size={14} />
              <span>+ नयाँ सदस्य थप्नुहोस्</span>
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <div className="dt-responsive-table-wrapper">
              <table style={{ width: '100%', fontSize: '0.78rem', borderCollapse: 'collapse', color: '#cbd5e1' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #3B76CC', textAlign: 'left', color: '#94a3b8' }}>
                    <th style={{ padding: '0.4rem' }}>#</th>
                    <th style={{ padding: '0.4rem' }}>सदस्यको नाम</th>
                    <th style={{ padding: '0.4rem' }}>नाता (Relation)</th>
                    <th style={{ padding: '0.4rem' }}>लिङ्ग</th>
                    <th style={{ padding: '0.4rem' }}>उमेर</th>
                    <th style={{ padding: '0.4rem' }}>पेशा</th>
                    <th style={{ padding: '0.4rem', textAlign: 'center' }}>हटाउने</th>
                  </tr>
                </thead>
                <tbody>
                  {(editingHouse.familyMembers || []).map((member: any, idx: number) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #1e293b' }}>
                      <td style={{ padding: '0.4rem', color: '#64748b' }}>{idx + 1}</td>
                      <td style={{ padding: '0.4rem' }}>
                        <input
                          type="text"
                          placeholder={idx === 0 ? editingHouse.householdName || 'घरमूलीको नाम' : `सदस्य ${idx + 1}`}
                          value={member.name}
                          onChange={(e) => onMemberChange(idx, 'name', e.target.value)}
                          style={{
                            width: '100%',
                            padding: '0.35rem 0.5rem',
                            backgroundColor: '#2460B9',
                            border: '1px solid #5B8EE0',
                            borderRadius: '4px',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                          }}
                        />
                      </td>
                      <td style={{ padding: '0.4rem' }}>
                        <select
                          value={member.relation}
                          onChange={(e) => onMemberChange(idx, 'relation', e.target.value)}
                          style={{
                            width: '100%',
                            padding: '0.35rem 0.5rem',
                            backgroundColor: '#2460B9',
                            border: '1px solid #5B8EE0',
                            borderRadius: '4px',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                          }}
                        >
                          <option value="घरमूली (Head)">घरमूली (Head)</option>
                          <option value="श्रीमती">श्रीमती (Wife)</option>
                          <option value="श्रीमान्">श्रीमान् (Husband)</option>
                          <option value="छोरा">छोरा (Son)</option>
                          <option value="छोरी">छोरी (Daughter)</option>
                          <option value="बुबा">बुबा (Father)</option>
                          <option value="आमा">आमा (Mother)</option>
                          <option value="बुहारी">बुहारी (Daughter-in-law)</option>
                          <option value="नाति/नातिना">नाति/नातिना (Grandchild)</option>
                          <option value="अन्य">अन्य (Other)</option>
                        </select>
                      </td>
                      <td style={{ padding: '0.4rem' }}>
                        <select
                          value={member.gender}
                          onChange={(e) => onMemberChange(idx, 'gender', e.target.value)}
                          style={{
                            width: '100%',
                            padding: '0.35rem 0.5rem',
                            backgroundColor: '#2460B9',
                            border: '1px solid #5B8EE0',
                            borderRadius: '4px',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                          }}
                        >
                          <option value="male">पुरुष</option>
                          <option value="female">महिला</option>
                          <option value="other">अन्य</option>
                        </select>
                      </td>
                      <td style={{ padding: '0.4rem' }}>
                        <input
                          type="number"
                          placeholder="उमेर"
                          value={member.age || ''}
                          onChange={(e) => onMemberChange(idx, 'age', e.target.value)}
                          style={{
                            width: '70px',
                            padding: '0.35rem 0.5rem',
                            backgroundColor: '#2460B9',
                            border: '1px solid #5B8EE0',
                            borderRadius: '4px',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                          }}
                        />
                      </td>
                      <td style={{ padding: '0.4rem' }}>
                        <input
                          type="text"
                          placeholder="कृषि, विद्यार्थी..."
                          value={member.occupation || ''}
                          onChange={(e) => onMemberChange(idx, 'occupation', e.target.value)}
                          style={{
                            width: '100%',
                            padding: '0.35rem 0.5rem',
                            backgroundColor: '#2460B9',
                            border: '1px solid #5B8EE0',
                            borderRadius: '4px',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                          }}
                        />
                      </td>
                      <td style={{ padding: '0.4rem', textAlign: 'center' }}>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => onRemoveMember(idx)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#ef4444',
                              cursor: 'pointer',
                              padding: '2px',
                            }}
                            title="हटाउनुहोस्"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Tab 2 Navigation Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.5rem' }}>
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
          <span>अघिल्लो (१. घरधुरी तथा आवास)</span>
        </button>
        <button
          type="button"
          onClick={onNextTab}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            backgroundColor: '#059669',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            padding: '0.55rem 1.25rem',
            fontSize: '0.84rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 4px 10px rgba(5, 150, 105, 0.3)',
          }}
        >
          <span>अर्को ट्याब (३. कृषि, पशुधन र जीविकोपार्जन)</span>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

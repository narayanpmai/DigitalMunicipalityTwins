import React from 'react';
import { WORKFLOW_STAGES, type BuildingPermit } from '../buildingPermitTypes';

interface BuildingPermitWorkflowTabProps {
  permits: BuildingPermit[];
  onInspectPermit: (permit: BuildingPermit) => void;
}

export const BuildingPermitWorkflowTab: React.FC<BuildingPermitWorkflowTabProps> = ({
  permits,
  onInspectPermit,
}) => {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
      {WORKFLOW_STAGES.map((stage, idx) => {
        const stagePermits = permits.filter((p) => p.status.includes(stage) || stage.includes(p.status));
        return (
          <div
            key={stage}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1.5px solid #e2e8f0',
              padding: '1.25rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '0.75rem',
                marginBottom: '1rem',
                borderBottom: '1.5px solid #f1f5f9',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '50%',
                    backgroundColor: '#312e81',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                  }}
                >
                  {idx + 1}
                </span>
                <strong style={{ fontSize: '0.92rem', color: '#0f172a' }}>{stage}</strong>
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  backgroundColor: stagePermits.length > 0 ? '#e0e7ff' : '#f1f5f9',
                  color: stagePermits.length > 0 ? '#3730a3' : '#94a3b8',
                }}
              >
                {stagePermits.length} वटा
              </span>
            </div>

            {stagePermits.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: '#94a3b8', fontSize: '0.82rem' }}>
                यस चरणमा हाल कुनै फाइल छैन।
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {stagePermits.map((sp) => (
                  <div
                    key={sp.id}
                    style={{
                      padding: '0.85rem',
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <strong style={{ color: '#312e81', fontSize: '0.85rem' }}>{sp.applicationNo}</strong>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.9rem' }}>
                          {sp.landOwnerName}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          वडा नं. {sp.wardNumber} | कित्ता नं. {sp.kittaNo} ({sp.totalFloors} तला)
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInspectPermit(sp)}
                        style={{
                          padding: '0.35rem 0.6rem',
                          borderRadius: '6px',
                          border: 'none',
                          background: '#312e81',
                          color: '#ffffff',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        जाँच / स्वीकृति
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

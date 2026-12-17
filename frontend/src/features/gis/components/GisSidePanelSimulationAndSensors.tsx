import React, { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { municipalityApi, type SensorItem } from '../../../api/municipality';
import { AlertTriangle, ShieldCheck, MapPin, RefreshCw, Zap } from 'lucide-react';
import type { BufferResult, RiskResult } from '../gisFacilityBuilder';

interface GisSidePanelSimulationAndSensorsProps {
  activeSideTab: 'simulation' | 'sensors';
  setActiveSideTab: (tab: 'facilities' | 'simulation' | 'sensors') => void;
  selectedLocation: { lat: number; lng: number; name?: string };
  setSelectedLocation: (loc: { lat: number; lng: number; name?: string }) => void;
  selectedWard: number | 'all';
  sensors: SensorItem[];
  effectiveSensors: SensorItem[];
  refetchSensors: () => void;
  isPublic: boolean;
  settings: any;
  handleStartEditPoint: (point: { id: string; name: string; categoryNepali?: string; lat: number; lng: number }) => void;
  onBufferDataChange: (data: BufferResult | undefined) => void;
}

export const GisSidePanelSimulationAndSensors: React.FC<GisSidePanelSimulationAndSensorsProps> = ({
  activeSideTab,
  setActiveSideTab,
  selectedLocation,
  setSelectedLocation,
  selectedWard,
  sensors,
  effectiveSensors,
  refetchSensors,
  isPublic,
  settings,
  handleStartEditPoint,
  onBufferDataChange,
}) => {
  const [bufferDistanceMeters, setBufferDistanceMeters] = useState<number>(500);
  const [hazardType, setHazardType] = useState<'flood' | 'landslide'>('landslide');

  // Telemetry Simulation Mutation
  const telemetryMutation = useMutation({
    mutationFn: ({ sensorId, value }: { sensorId: string; value: number }) =>
      municipalityApi.pushSensorTelemetry(sensorId, value),
    onSuccess: () => {
      refetchSensors();
    },
  });

  // FastAPI Buffer Mutation
  const bufferMutation = useMutation<
    BufferResult,
    Error,
    { lat: number; lng: number; buffer_meters: number }
  >({
    mutationFn: (params) => municipalityApi.calculateBuffer(params) as Promise<BufferResult>,
  });

  // FastAPI Risk Zoning Mutation
  const riskMutation = useMutation<
    RiskResult,
    Error,
    { ward_no: number; hazard_type: string }
  >({
    mutationFn: (params) => municipalityApi.analyzeRisk(params) as Promise<RiskResult>,
  });


  const handleRunSimulation = () => {
    if (!selectedLocation) return;
    bufferMutation.mutate({
      lat: selectedLocation.lat,
      lng: selectedLocation.lng,
      buffer_meters: bufferDistanceMeters,
    });

    const wardNum = typeof selectedWard === 'number' ? selectedWard : 3;
    riskMutation.mutate({
      ward_no: wardNum,
      hazard_type: hazardType,
    });
  };

  useEffect(() => {
    onBufferDataChange(bufferMutation.data);
  }, [bufferMutation.data, onBufferDataChange]);

  return (
    <>
          {/* Tab 2: AI Buffer & Risk Simulation */}
          {activeSideTab === 'simulation' && (
            <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1, paddingRight: '0.2rem' }}>
              {/* Selected Point Info */}
              <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#0369a1', fontWeight: 700, fontSize: '0.85rem' }}>
                  <MapPin size={16} />
                  <span>छानिएको केन्द्र बिन्दु:</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', marginTop: '0.3rem', color: 'var(--text-main)' }}>
                  {selectedLocation.name || 'नक्सा बिन्दु'}
                </div>
                <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '0.2rem', fontFamily: 'monospace' }}>
                  अक्षांश (Lat): {selectedLocation.lat.toFixed(5)}° N | देशान्तर (Lng): {selectedLocation.lng.toFixed(5)}° E
                </div>
              </div>

              {/* Buffer Radius Selector */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  <span>Shapely Geodesic बफर परिधि:</span>
                  <span style={{ color: '#0284c7', fontWeight: 700 }}>{bufferDistanceMeters} मिटर</span>
                </div>
                <input
                  type="range"
                  min="200"
                  max="2500"
                  step="100"
                  value={bufferDistanceMeters}
                  onChange={(e) => setBufferDistanceMeters(Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  <span>२०० मिटर</span>
                  <span>१००० मिटर</span>
                  <span>२५०० मिटर</span>
                </div>
              </div>

              {/* Hazard Type Selector */}
              <div>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                  प्राकृतिक विपद् संवेदनशीलता:
                </span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    onClick={() => setHazardType('landslide')}
                    style={{
                      flex: 1,
                      padding: '0.45rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      backgroundColor: hazardType === 'landslide' ? '#fee2e2' : 'white',
                      color: hazardType === 'landslide' ? '#991b1b' : 'var(--text-main)',
                    }}
                  >
                    पहिरो (Landslide)
                  </button>
                  <button
                    onClick={() => setHazardType('flood')}
                    style={{
                      flex: 1,
                      padding: '0.45rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      backgroundColor: hazardType === 'flood' ? '#e0f2fe' : 'white',
                      color: hazardType === 'flood' ? '#0369a1' : 'var(--text-main)',
                    }}
                  >
                    बाढी (Flood)
                  </button>
                </div>
              </div>

              {/* Simulation Action Button */}
              <button
                onClick={handleRunSimulation}
                disabled={bufferMutation.isPending || riskMutation.isPending}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  padding: '0.7rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: '#0284c7',
                  color: 'white',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                <RefreshCw size={16} className={bufferMutation.isPending ? 'spin' : ''} />
                <span>
                  {bufferMutation.isPending ? 'सिमुलेशन चल्दैछ...' : 'Shapely बफर तथा जोखिम विश्लेषण गर्नुहोस्'}
                </span>
              </button>

              {/* Results Display */}
              {bufferMutation.data && (
                <div style={{ padding: '0.85rem', borderRadius: '8px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#166534', fontWeight: 700, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    <ShieldCheck size={16} />
                    <span>Python FastAPI बफर पोलिगोन तयार भयो</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#14532d' }}>
                    नक्सामा <strong>{bufferMutation.data.buffer_radius_meters} मिटर</strong> को Geodesic पोलिगोन अङ्कित गरिएको छ।
                  </div>
                </div>
              )}

              {riskMutation.data && (
                <div
                  style={{
                    padding: '0.85rem',
                    borderRadius: '8px',
                    backgroundColor: riskMutation.data.risk_level === 'high' ? '#fef2f2' : '#fffbeb',
                    border: `1px solid ${riskMutation.data.risk_level === 'high' ? '#fecaca' : '#fef3c7'}`,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      color: riskMutation.data.risk_level === 'high' ? '#991b1b' : '#92400e',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      marginBottom: '0.25rem',
                    }}
                  >
                    <AlertTriangle size={16} />
                    <span>
                      जोखिम स्तर:{' '}
                      {riskMutation.data.risk_level === 'high' ? 'उच्च जोखिम (High Risk)' : 'मध्यम जोखिम (Medium Risk)'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-main)', marginTop: '0.25rem' }}>
                    <strong>सुरक्षित आश्रयस्थल:</strong> {riskMutation.data.evacuation_center}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
                    <strong>सुझाव:</strong> {riskMutation.data.recommended_action}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Live IoT Sensor Telemetry Stream */}
          {activeSideTab === 'sensors' && (
            <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1, paddingRight: '0.2rem' }}>
              {/* Simulation Actions */}
              <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: '#f8fafc', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Zap size={14} color="#f59e0b" />
                  <span>टेलिमेट्री सिमुलेटर (Telemetry Trigger)</span>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    onClick={() => telemetryMutation.mutate({ sensorId: 'SEN-MEL-01', value: 5.8 })}
                    disabled={telemetryMutation.isPending}
                    style={{
                      flex: 1,
                      padding: '0.4rem',
                      borderRadius: '4px',
                      backgroundColor: '#ef4444',
                      color: '#ffffff',
                      border: 'none',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    🚨 उच्च बाढी (५.८m)
                  </button>
                  <button
                    onClick={() => telemetryMutation.mutate({ sensorId: 'SEN-MEL-01', value: 3.2 })}
                    disabled={telemetryMutation.isPending}
                    style={{
                      flex: 1,
                      padding: '0.4rem',
                      borderRadius: '4px',
                      backgroundColor: '#10b981',
                      color: '#ffffff',
                      border: 'none',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    सामान्य रिसेट (३.२m)
                  </button>
                </div>
              </div>

              {/* Sensor Cards List */}
              {effectiveSensors.map((s) => {
                const isCritical = s.status === 'Critical';
                const isWarning = s.status === 'Warning';
                const statusColor = isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981';

                return (
                  <div
                    key={s.id}
                    onClick={() => {
                      setSelectedLocation({ lat: s.latitude, lng: s.longitude, name: s.name });
                      setActiveSideTab('simulation');
                    }}
                    style={{
                      padding: '0.75rem',
                      borderRadius: '8px',
                      border: `1px solid ${isCritical ? '#fca5a5' : 'var(--border)'}`,
                      backgroundColor: isCritical ? '#fef2f2' : '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                        {s.sensorId}
                      </span>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '0.15rem 0.45rem',
                          borderRadius: '4px',
                          backgroundColor: `${statusColor}20`,
                          color: statusColor,
                        }}
                      >
                        {s.status.toUpperCase()}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      {s.name}
                    </div>

                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      📍 {s.location || settings?.palika_name || 'स्थानीय तह'}
                    </div>

                    {/* Value readout */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '0.2rem' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>वर्तमान मापन:</span>
                      <strong style={{ fontSize: '1.1rem', color: statusColor }}>
                        {s.lastValue} {s.unit}
                      </strong>
                    </div>

                    {s.dangerThreshold && (
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                        खतरा थ्रेसहोल्ड: {s.dangerThreshold} {s.unit}
                      </div>
                    )}

                    {!isPublic && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.25rem', borderTop: '1px dashed #e2e8f0' }}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartEditPoint({
                              id: `sensor-${s.sensorId || s.id}`,
                              name: s.name,
                              categoryNepali: `IoT सेन्सर (${s.type})`,
                              lat: s.latitude,
                              lng: s.longitude,
                            });
                          }}
                          style={{
                            background: '#fef3c7',
                            border: '1px solid #f59e0b',
                            color: '#92400e',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            borderRadius: '4px',
                            padding: '0.2rem 0.48rem',
                            cursor: 'pointer',
                          }}
                        >
                          ✏️ स्थान सार्नुहोस्
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

    </>
  );
};

export default GisSidePanelSimulationAndSensors;

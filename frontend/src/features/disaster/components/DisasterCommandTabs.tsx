import React from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  CloudRain,
  Eye,
  Maximize2,
  MessageSquare,
  Mountain,
  Radio,
  RefreshCw,
  Send,
  ShieldAlert,
  Smartphone,
  Video,
  Waves,
  Zap,
} from 'lucide-react';
import type { CameraItem, SensorItem } from '../../../api/municipality';
import { useTenant } from '../../../context/TenantContext';
import type { BroadcastRecord, BroadcastStats } from '../disasterFallbackData';

export interface DisasterEmergencyTemplate {
  label: string;
  icon: React.ReactNode;
  type: string;
  title: string;
  msg: string;
}

export interface DisasterCommandTabsProps {
  activeTab: 'broadcast' | 'hydromet' | 'cameras';
  setActiveTab: React.Dispatch<
    React.SetStateAction<
      | 'events'
      | 'relief_inventory'
      | 'relief_funds'
      | 'vulnerable_settlements'
      | 'environmental_risks'
      | 'shelters'
      | 'hydromet'
      | 'cameras'
      | 'broadcast'
      | 'recovery_projects'
    >
  >;
  stats: BroadcastStats | undefined;
  history: BroadcastRecord[];
  sensors: SensorItem[];
  isSensorsLoading: boolean;
  refetchSensors: () => void;
  cameras: CameraItem[];
  isCamerasLoading: boolean;
  refetchCameras: () => void;
  cameraStats: any;
  activeSensorAlerts: SensorItem[];
  emergencyTemplates: DisasterEmergencyTemplate[];
  handleApplyTemplate: (tmpl: DisasterEmergencyTemplate) => void;
  handleApplySensorAlert: (sensor: SensorItem) => void;
  handleSendBroadcast: () => void;
  alertTitle: string;
  setAlertTitle: React.Dispatch<React.SetStateAction<string>>;
  alertMessage: string;
  setAlertMessage: React.Dispatch<React.SetStateAction<string>>;
  hazardType: string;
  setHazardType: React.Dispatch<React.SetStateAction<string>>;
  targetWard: number | 'all';
  setTargetWard: React.Dispatch<React.SetStateAction<number | 'all'>>;
  useSms: boolean;
  setUseSms: React.Dispatch<React.SetStateAction<boolean>>;
  useWhatsapp: boolean;
  setUseWhatsapp: React.Dispatch<React.SetStateAction<boolean>>;
  isSuccessNotification: boolean;
  broadcastMutation: { isPending: boolean };
  sensorTelemetryMutation: { mutate: (args: { sensorId: string; value: number }) => void; isPending: boolean };
  cameraFilter: string;
  setCameraFilter: React.Dispatch<React.SetStateAction<string>>;
  setSelectedCamera: React.Dispatch<React.SetStateAction<CameraItem | null>>;
  cameraPingMutation: { mutate: (args: { cameraId: string; count: number }) => void; isPending: boolean };
}

/**
 * Lazy-loaded telemetry & emergency communications tabs for DisasterPage
 * (Emergency SMS/WhatsApp Broadcast, Hydro-Met Early Warning Sensors, and Smart CCTV Cameras).
 */
export const DisasterCommandTabs: React.FC<DisasterCommandTabsProps> = ({
  activeTab,
  setActiveTab,
  stats,
  history,
  sensors,
  isSensorsLoading,
  refetchSensors,
  cameras,
  isCamerasLoading,
  refetchCameras,
  cameraStats,
  activeSensorAlerts,
  emergencyTemplates,
  handleApplyTemplate,
  handleApplySensorAlert,
  handleSendBroadcast,
  alertTitle,
  setAlertTitle,
  alertMessage,
  setAlertMessage,
  hazardType,
  setHazardType,
  targetWard,
  setTargetWard,
  useSms,
  setUseSms,
  useWhatsapp,
  setUseWhatsapp,
  isSuccessNotification,
  broadcastMutation,
  sensorTelemetryMutation,
  cameraFilter,
  setCameraFilter,
  setSelectedCamera,
  cameraPingMutation,
}) => {
  const { settings } = useTenant();
  return (
    <>
      {/* Tab 2: Citizen Emergency SMS & WhatsApp Broadcast Gateway */}
      {activeTab === 'broadcast' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* KPI Header Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(225, 29, 72, 0.1)', color: '#e11d48' }}>
                <Send size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>पठाइएको आपतकालीन SMS</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{stats?.totalSmsDelivered?.toLocaleString() || '१२,६४०'} सन्देश</div>
              </div>
            </div>

            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                <CheckCircle2 size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>डेलिभरी सफलता दर</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{stats?.deliverySuccessRate || 99.4}%</div>
              </div>
            </div>

            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#2563eb' }}>
                <Radio size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>गेटवे स्थिति</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#166534' }}>NTC + Ncell + WhatsApp</div>
              </div>
            </div>
          </div>

          {/* Success Banner */}
          {isSuccessNotification && (
            <div style={{ padding: '1rem', borderRadius: '8px', backgroundColor: '#dcfce7', border: '1px solid #86efac', color: '#166534', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={20} />
              <span>
                <strong>सफलतापूर्वक प्रसारण सम्पन्न!</strong> आपतकालीन सतर्कता SMS तथा WhatsApp सन्देश तोकिएका नागरिकहरूको मोबाइलमा सफलतापूर्वक पठाइयो।
              </span>
            </div>
          )}

          {/* Real-time IoT Threshold Alert Trigger */}
          {activeSensorAlerts.length > 0 && (
            <div
              style={{
                padding: '1.25rem',
                borderRadius: '12px',
                backgroundColor: '#fff1f2',
                border: '2px solid #e11d48',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem',
                boxShadow: '0 4px 12px rgba(225, 29, 72, 0.15)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ padding: '0.6rem', borderRadius: '50%', backgroundColor: '#e11d48', color: '#ffffff', display: 'flex' }}>
                  <ShieldAlert size={24} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, color: '#9f1239', fontSize: '1.05rem' }}>
                    🚨 प्रत्यक्ष IoT सेन्सर खतरा पूर्वसूचना ({activeSensorAlerts.length} वटा सेन्सर जोखिम स्तरमा!)
                  </div>
                  <div style={{ fontSize: '0.825rem', color: '#be123c', marginTop: '0.2rem' }}>
                    {activeSensorAlerts.map(s => `${s.name} (वडा ${s.ward}): ${s.currentValue} ${s.unit} [${s.status}]`).join(' • ')}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {activeSensorAlerts.map(sensor => (
                  <button
                    key={sensor.sensorId}
                    onClick={() => handleApplySensorAlert(sensor)}
                    className="dt-btn dt-btn-sm"
                    style={{
                      backgroundColor: '#e11d48',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      cursor: 'pointer',
                    }}
                  >
                    <Send size={14} />
                    <span>{sensor.name} को SMS अलर्ट तयार गर्नुहोस्</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Composer & Phone Simulator Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.8fr) minmax(320px, 1.2fr)', gap: '1.5rem' }}>
            {/* Left: Composer Box */}
            <div className="dt-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MessageSquare size={18} color="#e11d48" />
                <span>आपतकालीन अलर्ट कम्पोजर (Broadcast Composer)</span>
              </h3>

              {/* Emergency Templates */}
              <div>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
                  द्रुत आपतकालीन टेम्पलेटहरू (Quick Templates):
                </span>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {emergencyTemplates.map((t, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleApplyTemplate(t)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.35rem 0.65rem',
                        borderRadius: '6px',
                        border: '1px solid var(--border)',
                        backgroundColor: '#f8fafc',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {t.icon}
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Title Input */}
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.3rem' }}>
                  सतर्कता सूचनाको शीर्षक (Alert Title):
                </label>
                <input
                  type="text"
                  className="dt-input"
                  value={alertTitle}
                  onChange={(e) => setAlertTitle(e.target.value)}
                  style={{ width: '100%', fontSize: '0.9rem' }}
                />
              </div>

              {/* Message Body */}
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.3rem' }}>
                  नागरिकलाई जाने SMS/WhatsApp सन्देश (Message Body):
                </label>
                <textarea
                  className="dt-input"
                  rows={4}
                  value={alertMessage}
                  onChange={(e) => setAlertMessage(e.target.value)}
                  style={{ width: '100%', fontSize: '0.9rem', lineHeight: '1.5' }}
                />
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'right', marginTop: '0.2rem' }}>
                  अक्षर गणना: {alertMessage.length} (१६० क्यारेक्टर = १ SMS)
                </div>
              </div>

              {/* Target Ward & Channels */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.3rem' }}>
                    लक्षित वडा (Target Ward):
                  </label>
                  <select
                    className="dt-select"
                    value={targetWard}
                    onChange={(e) => setTargetWard(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                    style={{ width: '100%' }}
                  >
                    <option value="all">सबै वडाहरू (५,२३४ घरधुरी)</option>
                    {getTenantWardNumbers().map((w) => (
                      <option key={w} value={w}>
                        वडा नं. {w}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.3rem' }}>
                    प्रसारण माध्यम (Channels):
                  </label>
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '0.4rem' }}>
                    <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={useSms} onChange={(e) => setUseSms(e.target.checked)} />
                      <span>बल्क SMS</span>
                    </label>
                    <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={useWhatsapp} onChange={(e) => setUseWhatsapp(e.target.checked)} />
                      <span>WhatsApp</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={handleSendBroadcast}
                disabled={broadcastMutation.isPending || !alertMessage.trim()}
                style={{
                  padding: '0.75rem 1.5rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: '#e11d48',
                  color: '#ffffff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  cursor: 'pointer',
                  marginTop: '0.5rem',
                  transition: 'all 0.15s ease',
                }}
              >
                <Send size={18} />
                <span>
                  {broadcastMutation.isPending ? 'प्रसारण भइरहेको छ...' : '🚨 नागरिकहरूलाई आपतकालीन अलर्ट प्रसारण गर्नुहोस्'}
                </span>
              </button>
            </div>

            {/* Right: Realistic Mobile Phone Preview */}
            <div className="dt-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Smartphone size={16} />
                <span>नागरिकको मोबाइलमा देखिने सन्देश (Live SMS Preview)</span>
              </div>

              {/* Simulated Phone Frame */}
              <div
                style={{
                  width: '280px',
                  height: '460px',
                  backgroundColor: '#0f172a',
                  borderRadius: '36px',
                  border: '8px solid #334155',
                  boxShadow: '0 12px 30px rgba(0,0,0,0.25)',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {/* Phone Speaker Notch */}
                <div style={{ width: '80px', height: '6px', backgroundColor: '#334155', borderRadius: '3px', margin: '0 auto 1rem' }} />

                {/* Sender Header */}
                <div style={{ textAlign: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
                  <div style={{ color: '#ffffff', fontSize: '0.8rem', fontWeight: 700 }}>PALIKA-ALERT</div>
                  <div style={{ color: '#94a3b8', fontSize: '0.65rem' }}>पाँचपोखरी थाङपाल गाउँपालिका</div>
                </div>

                {/* SMS Bubble */}
                <div
                  style={{
                    backgroundColor: '#1e293b',
                    color: '#f8fafc',
                    padding: '0.85rem',
                    borderRadius: '14px',
                    fontSize: '0.8rem',
                    lineHeight: '1.45',
                    border: '1px solid #475569',
                    wordBreak: 'break-word',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#f43f5e', marginBottom: '0.3rem', fontSize: '0.8rem' }}>
                    {alertTitle}
                  </div>
                  <div>{alertMessage}</div>
                  <div style={{ fontSize: '0.65rem', color: '#94a3b8', textAlign: 'right', marginTop: '0.4rem' }}>
                    अहिले • NTC/Ncell SMS
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Broadcast History Table */}
          <div className="dt-card">
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Clock size={18} color="var(--primary)" />
              <span>हालै पठाइएका आपतकालीन अलर्टहरूको इतिहास (Broadcast History)</span>
            </h3>
            <div className="dt-table-wrapper">
              <div className="dt-responsive-table-wrapper">
<table className="dt-table">
                <thead>
                  <tr>
                    <th>सूचना शीर्षक</th>
                    <th>प्रकार</th>
                    <th>लक्षित क्षेत्र</th>
                    <th>माध्यम</th>
                    <th>प्राप्तकर्ता (घरधुरी)</th>
                    <th>मिति (B.S.)</th>
                    <th>डेलिभरी स्थिति</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((rec) => (
                    <tr key={rec.id}>
                      <td style={{ fontWeight: 600 }}>{rec.title}</td>
                      <td>
                        <span className="dt-badge dt-badge-danger">{rec.hazardType}</span>
                      </td>
                      <td>{rec.targetWard === 'all' ? 'सम्पूर्ण पालिका' : `वडा नं. ${rec.targetWard}`}</td>
                      <td>{rec.channels.join(', ').toUpperCase()}</td>
                      <td>
                        <strong>{rec.recipientsCount.toLocaleString()}</strong> मोबाइल
                      </td>
                      <td>{rec.timestampBs}</td>
                      <td>
                        <span
                          style={{
                            padding: '0.2rem 0.5rem',
                            borderRadius: '4px',
                            backgroundColor: '#dcfce7',
                            color: '#166534',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.2rem',
                          }}
                        >
                          <CheckCircle2 size={12} />
                          <span>सफलतापूर्वक डेलिभर</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
</div>
            </div>
          </div>
        </div>
      )}

      
      {/* Tab: IoT Hydromet - River Level & Rainfall Stations */}
      {activeTab === 'hydromet' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Active Flood Alert Banner if any sensor exceeds warning/critical */}
          {activeSensorAlerts.length > 0 && (
            <div
              style={{
                padding: '1rem 1.25rem',
                borderRadius: '8px',
                backgroundColor: '#fef2f2',
                border: '2px solid #ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.15)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: '#ef4444',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    animation: 'pulse 1.5s infinite',
                  }}
                >
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#991b1b' }}>
                    🚨 उच्च विपद् जोखिम सतर्कता: {activeSensorAlerts.map(s => s.name.split('(')[0]).join(', ')} खतरा स्तर पार!
                  </h4>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.825rem', color: '#b91c1c' }}>
                    नदीको जलसतह वा वर्षा मापन खतरा विन्दु भन्दा माथि पुगेको छ। तुरुन्तै तटीय बस्तीमा पूर्वसूचना साइरन तथा SMS प्रसारण गर्नुहोस्।
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setAlertTitle('मेलम्ची खोला तटीय क्षेत्र उच्च बाढी सतर्कता');
                  setAlertMessage('🚨 पाँचपोखरी थाङपाल गाउँपालिका आपतकालीन सतर्कता: मेलम्ची खोलामा जलसतह ' + (sensors.find(s => s.sensorId === 'SEN-MEL-01')?.lastValue || '5.8') + ' मिटर पुगेको छ। तटीय क्षेत्रका सम्पूर्ण नागरिकहरू तुरुन्तै नजिकको अग्लो र सुरक्षित आश्रयस्थलमा जानुहोला। सम्पर्क: ' + (settings?.phone || '९७४९३२६६०६') + '।');
                  setActiveTab('broadcast');
                }}
                className="dt-btn dt-btn-primary"
                style={{ backgroundColor: '#dc2626', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}
              >
                <Send size={15} /> नागरिक SMS/WhatsApp प्रसारण गर्नुहोस्
              </button>
            </div>
          )}

          {/* Hydromet Overview KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div className="dt-card" style={{ borderLeft: '4px solid #0284c7', padding: '1rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>कुल IoT स्टेशनहरू</span>
                <Activity size={20} color="#0284c7" />
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.3rem' }}>
                {sensors.length} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: '#64748b' }}>केन्द्रहरू</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#0284c7', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <CheckCircle2 size={12} /> २४/७ स्वचालित टेलिमेट्री सक्रिय
              </div>
            </div>

            <div className="dt-card" style={{ borderLeft: '4px solid #2563eb', padding: '1rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>नदी जलसतह स्टेशन (River)</span>
                <Waves size={20} color="#2563eb" />
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.3rem' }}>
                {sensors.filter(s => s.type === 'river_level').length} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: '#64748b' }}>स्थान</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#2563eb', marginTop: '0.2rem' }}>
                मेलम्ची खोला पुल तथा गुन्सा तटीय क्षेत्र
              </div>
            </div>

            <div className="dt-card" style={{ borderLeft: '4px solid #06b6d4', padding: '1rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>स्वचालित वर्षामापन केन्द्र (Rain)</span>
                <CloudRain size={20} color="#06b6d4" />
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.3rem' }}>
                {sensors.filter(s => s.type === 'rain_gauge').length} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: '#64748b' }}>केन्द्र</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#06b6d4', marginTop: '0.2rem' }}>
                भोताङ वडा कार्यालय स्वचालित वर्षा गेज
              </div>
            </div>

            <div className="dt-card" style={{ borderLeft: '4px solid #10b981', padding: '1rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>मौसम तथा पहिरो सेन्सर</span>
                <Mountain size={20} color="#10b981" />
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.3rem' }}>
                {sensors.filter(s => s.type === 'landslide_motion' || s.type === 'weather_station').length} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: '#64748b' }}>स्टेशन</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#10b981', marginTop: '0.2rem' }}>
                पाँचपोखरी ताल मौसम र मानेखर्क इनक्लिनोमिटर
              </div>
            </div>
          </div>

          {/* IoT Telemetry Simulation & Testing Toolbar */}
          <div
            className="dt-card"
            style={{
              padding: '1rem 1.25rem',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Zap size={16} color="#f59e0b" />
                <span>IoT टेलिमेट्री सिमुलेटर तथा परीक्षण (Disaster Early Warning Drill Simulator)</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.15rem' }}>
                आपतकालीन अभ्यास वा परीक्षणका लागि सेन्सरको रिडिङ उच्च बनाएर पूर्वसूचना साइरन तथा अलर्ट प्रणाली जाँच्नुहोस्।
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                onClick={() => sensorTelemetryMutation.mutate({ sensorId: 'SEN-MEL-01', value: 5.8 })}
                disabled={sensorTelemetryMutation.isPending}
                className="dt-btn"
                style={{ backgroundColor: '#ef4444', color: '#ffffff', fontSize: '0.8rem', padding: '0.4rem 0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              >
                🚨 उच्च बाढी सिमुलेट (Melamchi 5.8m)
              </button>
              <button
                onClick={() => sensorTelemetryMutation.mutate({ sensorId: 'SEN-BHO-02', value: 92.0 })}
                disabled={sensorTelemetryMutation.isPending}
                className="dt-btn"
                style={{ backgroundColor: '#f59e0b', color: '#ffffff', fontSize: '0.8rem', padding: '0.4rem 0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              >
                🌧️ भारी वर्षा सिमुलेट (Bhotang 92mm)
              </button>
              <button
                onClick={() => {
                  sensorTelemetryMutation.mutate({ sensorId: 'SEN-MEL-01', value: 3.2 });
                  sensorTelemetryMutation.mutate({ sensorId: 'SEN-BHO-02', value: 42.0 });
                }}
                disabled={sensorTelemetryMutation.isPending}
                className="dt-btn"
                style={{ backgroundColor: '#10b981', color: '#ffffff', fontSize: '0.8rem', padding: '0.4rem 0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              >
                <RefreshCw size={13} /> सामान्य अवस्था रिसेट
              </button>
              <button
                onClick={() => refetchSensors()}
                className="dt-btn"
                style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', color: '#475569', fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                title="रिफ्रेस गर्नुहोस्"
              >
                <RefreshCw size={14} className={isSensorsLoading ? 'spin' : ''} />
              </button>
            </div>
          </div>

          {/* Live Sensor Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
            {sensors.map((s) => {
              const isCritical = s.status === 'Critical';
              const isWarning = s.status === 'Warning';
              const statusColor = isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981';
              const statusBg = isCritical ? '#fef2f2' : isWarning ? '#fffbeb' : '#f0fdf4';
              const threshold = s.dangerThreshold || (s.type === 'river_level' ? 5.0 : 80.0);
              const percentage = Math.min(Math.round((s.lastValue / threshold) * 100), 100);

              let icon = <Waves size={24} color="#2563eb" />;
              let typeNepali = 'नदी जलसतह सेन्सर';
              if (s.type === 'rain_gauge') {
                icon = <CloudRain size={24} color="#06b6d4" />;
                typeNepali = 'स्वचालित वर्षा मापन केन्द्र';
              } else if (s.type === 'landslide_motion') {
                icon = <Mountain size={24} color="#f59e0b" />;
                typeNepali = 'पहिरो इनक्लिनोमिटर';
              } else if (s.type === 'weather_station') {
                icon = <Activity size={24} color="#8b5cf6" />;
                typeNepali = 'हिमाली मौसम केन्द्र';
              }

              return (
                <div
                  key={s.id || s.sensorId}
                  className="dt-card"
                  style={{
                    backgroundColor: '#ffffff',
                    border: `1.5px solid ${isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#e2e8f0'}`,
                    borderRadius: '12px',
                    padding: '1.25rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    boxShadow: isCritical ? '0 6px 16px rgba(239, 68, 68, 0.12)' : '0 2px 6px rgba(0,0,0,0.04)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div>
                    {/* Header: ID, Name, Status Badge */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.6rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <div style={{ padding: '0.5rem', borderRadius: '8px', backgroundColor: statusBg }}>
                          {icon}
                        </div>
                        <div>
                          <span style={{ fontSize: '0.725rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            {s.sensorId} • {typeNepali}
                          </span>
                          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: '0.1rem 0 0' }}>
                            {s.name}
                          </h3>
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '6px',
                          backgroundColor: statusBg,
                          color: statusColor,
                          border: `1px solid ${statusColor}40`,
                        }}
                      >
                        {isCritical ? 'खतरा (Critical)' : isWarning ? 'सचेत (Warning)' : 'सामान्य (Normal)'}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.8rem' }}>
                      <span>📍 स्थान: <strong>{s.location || 'पाँचपोखरी थाङपाल'}</strong></span>
                      {s.latitude && s.longitude && (
                        <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>({s.latitude.toFixed(3)}, {s.longitude.toFixed(3)})</span>
                      )}
                    </div>

                    {/* Current Reading Hero */}
                    <div
                      style={{
                        padding: '0.85rem 1rem',
                        borderRadius: '8px',
                        backgroundColor: statusBg,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        marginBottom: '0.75rem',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>हालको मापन (Live Reading)</div>
                        <div style={{ fontSize: '2.2rem', fontWeight: 800, color: statusColor, lineHeight: 1.1 }}>
                          {s.lastValue} <span style={{ fontSize: '1.1rem', fontWeight: 600 }}>{s.unit}</span>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>खतरा थ्रेसहोल्ड (Danger)</div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#dc2626' }}>
                          {threshold} {s.unit}
                        </div>
                      </div>
                    </div>

                    {/* Threshold Progress Bar */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>
                        <span>जोखिम स्तर (Threshold Reach)</span>
                        <span style={{ fontWeight: 700, color: statusColor }}>{percentage}%</span>
                      </div>
                      <div style={{ width: '100%', height: '8px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${percentage}%`,
                            height: '100%',
                            backgroundColor: statusColor,
                            borderRadius: '4px',
                            transition: 'width 0.5s ease',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Footer & Actions */}
                  <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '0.725rem', color: '#94a3b8' }}>
                      पछिल्लो अपडेट: {s.lastPing ? new Date(s.lastPing).toLocaleTimeString() : 'अहिले'}
                    </div>
                    {isCritical || isWarning ? (
                      <button
                        onClick={() => {
                          setAlertTitle(`${s.name.split('(')[0]} सतर्कता सूचना`);
                          setAlertMessage(`🚨 पाँचपोखरी थाङपाल गाउँपालिका सूचना: ${s.name.split('(')[0]} मा जलसतह/वर्षा ${s.lastValue}${s.unit} पुगेको छ। खतरा विन्दु ${threshold}${s.unit} नजिक पुगेकाले सतर्क रहन अनुरोध छ।`);
                          setActiveTab('broadcast');
                        }}
                        className="dt-btn"
                        style={{ backgroundColor: '#dc2626', color: '#ffffff', fontSize: '0.75rem', padding: '0.3rem 0.6rem', fontWeight: 600 }}
                      >
                        ⚠️ SMS सतर्कता पठाउनुहोस्
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 600 }}>
                        ✓ सामान्य अवस्था
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detailed Sensor Telemetry Log Table */}
          <div className="dt-card">
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.75rem' }}>
              📊 सम्पूर्ण IoT स्टेशनहरूको प्राविधिक विवरण तालिका
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                    <th style={{ padding: '0.6rem 0.8rem' }}>सेन्सर आईडी</th>
                    <th style={{ padding: '0.6rem 0.8rem' }}>स्टेशनको नाम</th>
                    <th style={{ padding: '0.6rem 0.8rem' }}>प्रकार</th>
                    <th style={{ padding: '0.6rem 0.8rem' }}>स्थान</th>
                    <th style={{ padding: '0.6rem 0.8rem' }}>पछिल्लो रिडिङ</th>
                    <th style={{ padding: '0.6rem 0.8rem' }}>खतरा स्तर</th>
                    <th style={{ padding: '0.6rem 0.8rem' }}>स्थिति</th>
                    <th style={{ padding: '0.6rem 0.8rem' }}>परीक्षण कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {sensors.map(s => (
                    <tr key={s.id || s.sensorId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.6rem 0.8rem', fontWeight: 700, color: '#0284c7' }}>{s.sensorId}</td>
                      <td style={{ padding: '0.6rem 0.8rem', fontWeight: 600 }}>{s.name}</td>
                      <td style={{ padding: '0.6rem 0.8rem', color: '#64748b' }}>{s.type}</td>
                      <td style={{ padding: '0.6rem 0.8rem' }}>{s.location || '-'}</td>
                      <td style={{ padding: '0.6rem 0.8rem', fontWeight: 700 }}>{s.lastValue} {s.unit}</td>
                      <td style={{ padding: '0.6rem 0.8rem', color: '#dc2626' }}>{s.dangerThreshold || '-'} {s.unit}</td>
                      <td style={{ padding: '0.6rem 0.8rem' }}>
                        <span
                          style={{
                            padding: '0.2rem 0.5rem',
                            borderRadius: '4px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            backgroundColor: s.status === 'Critical' ? '#fee2e2' : s.status === 'Warning' ? '#fef3c7' : '#dcfce7',
                            color: s.status === 'Critical' ? '#991b1b' : s.status === 'Warning' ? '#92400e' : '#166534',
                          }}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td style={{ padding: '0.6rem 0.8rem' }}>
                        <button
                          onClick={() => sensorTelemetryMutation.mutate({ sensorId: s.sensorId, value: (s.dangerThreshold || 5.0) + 0.5 })}
                          className="dt-btn"
                          style={{ fontSize: '0.7rem', padding: '0.2rem 0.45rem', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1' }}
                        >
                          अलर्ट जाँच्नुहोस्
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
</div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: CCTV Cameras & AI Live Surveillance Grid */}
      {activeTab === 'cameras' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* CCTV Overview Statistics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div className="dt-card" style={{ borderLeft: '4px solid #7c3aed', padding: '1rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>कुल CCTV क्यामेरा</span>
                <Video size={20} color="#7c3aed" />
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.3rem' }}>
                {cameras.length} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: '#64748b' }}>वटा</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#7c3aed', marginTop: '0.2rem' }}>
                सबै रणनीतिक विन्दुमा २४/७ जडान
              </div>
            </div>

            <div className="dt-card" style={{ borderLeft: '4px solid #10b981', padding: '1rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>सक्रिय लाइभ स्ट्रिम</span>
                <Camera size={20} color="#10b981" />
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10b981', marginTop: '0.3rem' }}>
                {cameras.filter(c => c.status === 'Active').length} / {cameras.length}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#10b981', marginTop: '0.2rem' }}>
                १००% नेटवर्क कभरेज अनलाइन
              </div>
            </div>

            <div className="dt-card" style={{ borderLeft: '4px solid #f59e0b', padding: '1rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>आजको AI भिजिटर / ट्राफिक</span>
                <Activity size={20} color="#f59e0b" />
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.3rem' }}>
                {cameraStats?.todayTotal || cameras.reduce((acc, c) => acc + (c.todayVisitorCount || 0), 0)}{' '}
                <span style={{ fontSize: '0.9rem', fontWeight: 500, color: '#64748b' }}>जना</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#f59e0b', marginTop: '0.2rem' }}>
                स्वचालित AI गति पहिचान काउन्टर
              </div>
            </div>

            <div className="dt-card" style={{ borderLeft: '4px solid #0284c7', padding: '1rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>कुल संचित निगरानी रेकर्ड</span>
                <Eye size={20} color="#0284c7" />
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.3rem' }}>
                {cameraStats?.allTimeTotal || cameras.reduce((acc, c) => acc + (c.totalVisitorCount || 0), 0)}{' '}
                <span style={{ fontSize: '0.9rem', fontWeight: 500, color: '#64748b' }}>रेकर्ड</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#0284c7', marginTop: '0.2rem' }}>
                सुरक्षा तथा विपद् अडिट लग
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'सबै क्यामेरा' },
                { id: 'Entrance', label: 'प्रवेशद्वार (Gate)' },
                { id: 'Flood', label: 'नदी तथा बाढी निगरानी' },
                { id: 'Heritage', label: 'सम्पदा तथा भीड' },
                { id: 'Hazard', label: 'पहिरो/जोखिम क्षेत्र' },
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setCameraFilter(f.id)}
                  style={{
                    padding: '0.4rem 0.8rem',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    backgroundColor: cameraFilter === f.id ? '#7c3aed' : '#ffffff',
                    color: cameraFilter === f.id ? '#ffffff' : '#64748b',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => refetchCameras()}
                className="dt-btn"
                style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              >
                <RefreshCw size={14} className={isCamerasLoading ? 'spin' : ''} /> क्यामेरा रिफ्रेस
              </button>
            </div>
          </div>

          {/* Live CCTV Stream Video Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
            {cameras
              .filter(c => {
                if (cameraFilter === 'all') return true;
                return (c.type || '').toLowerCase().includes(cameraFilter.toLowerCase());
              })
              .map(cam => {
                const isActive = cam.status === 'Active';

                return (
                  <div
                    key={cam.id || cam.cameraId}
                    className="dt-card"
                    style={{
                      padding: '0',
                      overflow: 'hidden',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      backgroundColor: '#ffffff',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    {/* Camera Card Top Bar */}
                    <div
                      style={{
                        padding: '0.75rem 1rem',
                        backgroundColor: '#0f172a',
                        color: '#ffffff',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Camera size={16} color="#a78bfa" />
                        <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>{cam.cameraId}: {cam.name.split('(')[0]}</span>
                      </div>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '0.15rem 0.5rem',
                          borderRadius: '4px',
                          backgroundColor: isActive ? '#10b981' : '#ef4444',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                        }}
                      >
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#fff' }} />
                        {isActive ? 'LIVE' : 'OFFLINE'}
                      </span>
                    </div>

                    {/* Simulated High-Tech CCTV Viewport or Live Stream */}
                    <div
                      onClick={() => setSelectedCamera(cam)}
                      style={{
                        position: 'relative',
                        height: '210px',
                        backgroundColor: '#070b14',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        overflow: 'hidden',
                      }}
                    >
                      {cam.streamUrl && cam.streamUrl.startsWith('http') ? (
                        <iframe 
                          src={cam.streamUrl} 
                          width="100%" 
                          height="100%" 
                          style={{ border: 'none', zIndex: 10 }} 
                          allowFullScreen
                        />
                      ) : (
                        <>
                          {/* Grid / Lens Overlay */}
                          <div
                            style={{
                              position: 'absolute',
                              inset: 0,
                              backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.05) 1px, transparent 1px)',
                              backgroundSize: '24px 24px',
                              opacity: 0.8,
                            }}
                          />

                          {/* Corner Target Markers */}
                          <div style={{ position: 'absolute', top: '10px', left: '10px', width: '16px', height: '16px', borderTop: '2px solid #38bdf8', borderLeft: '2px solid #38bdf8' }} />
                          <div style={{ position: 'absolute', top: '10px', right: '10px', width: '16px', height: '16px', borderTop: '2px solid #38bdf8', borderRight: '2px solid #38bdf8' }} />
                          <div style={{ position: 'absolute', bottom: '10px', left: '10px', width: '16px', height: '16px', borderBottom: '2px solid #38bdf8', borderLeft: '2px solid #38bdf8' }} />
                          <div style={{ position: 'absolute', bottom: '10px', right: '10px', width: '16px', height: '16px', borderBottom: '2px solid #38bdf8', borderRight: '2px solid #38bdf8' }} />

                          {/* Top Viewport Watermark & REC indicator */}
                          <div
                        style={{
                          position: 'absolute',
                          top: '10px',
                          left: '32px',
                          right: '32px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '0.7rem',
                          fontFamily: 'monospace',
                          color: '#e2e8f0',
                          zIndex: 2,
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#ef4444', fontWeight: 700 }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#ef4444', display: 'inline-block', animation: 'pulse 1.2s infinite' }} />
                          ● REC
                        </span>
                        <span style={{ color: '#94a3b8' }}>{cam.type}</span>
                        <span style={{ color: '#38bdf8' }}>{new Date().toLocaleTimeString()} NPT</span>
                      </div>

                      {/* Center Viewport Graphic */}
                      <div style={{ textAlign: 'center', zIndex: 1, color: '#94a3b8' }}>
                        <div
                          style={{
                            width: '54px',
                            height: '54px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(255,255,255,0.06)',
                            border: '1px solid rgba(255,255,255,0.15)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 0.5rem',
                          }}
                        >
                          <Video size={28} color="#a78bfa" />
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 600 }}>{cam.location || 'Panchpokhari'}</div>
                        <div style={{ fontSize: '0.68rem', color: '#64748b' }}>क्लिक गरी पूर्ण स्क्रिन हेर्नुहोस्</div>
                      </div>

                      {/* Bottom Technical Telemetry */}
                      <div
                        style={{
                          position: 'absolute',
                          bottom: '10px',
                          left: '32px',
                          right: '32px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.68rem',
                          fontFamily: 'monospace',
                          color: '#64748b',
                          zIndex: 2,
                        }}
                      >
                        <span>1080P FHD @ 30FPS</span>
                        <span>BITRATE: 2.4Mbps</span>
                      </div>
                        </>
                      )}
                    </div>

                    {/* Card Content Details */}
                    <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                        <span style={{ color: '#64748b' }}>📍 स्थान:</span>
                        <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{cam.location || '-'}</span>
                      </div>

                      <div
                        style={{
                          padding: '0.6rem 0.8rem',
                          borderRadius: '8px',
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.7rem', color: '#64748b' }}>आजको AI भिजिटर संख्या</div>
                          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#7c3aed' }}>
                            {cam.todayVisitorCount} <span style={{ fontSize: '0.75rem', fontWeight: 500 }}>जना</span>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.7rem', color: '#64748b' }}>कुल संचित संख्या</div>
                          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#1e293b' }}>
                            {cam.totalVisitorCount} <span style={{ fontSize: '0.75rem', fontWeight: 500 }}>जना</span>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div style={{ display: 'flex', gap: '0.4rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.6rem' }}>
                        <button
                          onClick={() => cameraPingMutation.mutate({ cameraId: cam.cameraId, count: 5 })}
                          disabled={cameraPingMutation.isPending}
                          className="dt-btn"
                          style={{
                            flex: 1,
                            backgroundColor: '#f5f3ff',
                            border: '1px solid #ddd6fe',
                            color: '#6d28d9',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            padding: '0.35rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.25rem',
                          }}
                        >
                          <Activity size={12} /> AI काउन्ट पिंग (+५)
                        </button>
                        <button
                          onClick={() => setSelectedCamera(cam)}
                          className="dt-btn"
                          style={{
                            flex: 1,
                            backgroundColor: '#0f172a',
                            color: '#ffffff',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            padding: '0.35rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.25rem',
                          }}
                        >
                          <Maximize2 size={12} /> पूर्ण स्क्रिन
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

    </>
  );
};

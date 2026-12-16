import React, { lazy, Suspense, useState, useEffect } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getSensorsSocket } from '../../api/socket';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { sectoralApi } from '../../api/sectoral';
import { municipalityApi, type SensorItem, type CameraItem } from '../../api/municipality';
import { disasterApi } from '../../api/disaster';
import type { DisasterEvent, EmergencyContact, Shelter, ReliefInventoryItem, DisasterFundDistribution, VulnerableSettlement } from '../../api/disaster';
import { api } from '../../api/client';
import { useTenant } from '../../context/TenantContext';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import {
  PhoneCall,
  AlertTriangle,
  Send,
  MessageSquare,
  Smartphone,
  CheckCircle2,
  Building,
  Radio,
  Clock,
  Waves,
  Mountain,
  CloudSnow,
  Plus,
  Download,
  Trash2,
  Edit,
  CheckCircle,
  Video,
  Camera,
  Activity,
  CloudRain,
  Zap,
  RefreshCw,
  Eye,
  Maximize2,
  ShieldAlert,
  Gauge,
  Sliders,
  ExternalLink,
  Tent,
  MapPin,
  Users,
  Droplets,
  Package,
  Boxes,
  Warehouse,
  Coins,
  ShieldCheck,
  Home,
  CheckSquare,
  HardHat,
} from 'lucide-react';
import {
  INITIAL_RELIEF_FUNDS,
  INITIAL_RELIEF_INVENTORY,
  INITIAL_VULNERABLE_SETTLEMENTS,
  RAMECHHAP_RELIEF_FUNDS,
  RAMECHHAP_RELIEF_INVENTORY,
  RAMECHHAP_VULNERABLE_SETTLEMENTS,
  type BroadcastRecord,
  type BroadcastStats,
} from './disasterFallbackData';

const RecoveryProjectsTab = lazy(() =>
  import('./components/RecoveryProjectsTab').then((m) => ({ default: m.RecoveryProjectsTab })),
);
const DisasterCommandTabs = lazy(() =>
  import('./components/DisasterCommandTabs').then((m) => ({ default: m.DisasterCommandTabs })),
);
const DisasterPageModals = lazy(() =>
  import('./components/DisasterPageModals').then((m) => ({ default: m.DisasterPageModals })),
);

export const DisasterPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();
  const confirmRemove = async (message: string, onAccepted: () => void) => {
    const ok = await confirm({
      title: 'हटाउने पुष्टि गर्नुहोस्',
      message,
      confirmText: 'हटाउनुहोस्',
      tone: 'danger',
    });
    if (ok) onAccepted();
  };
  const { tenantId, settings } = useTenant();
  const [activeTab, setActiveTab] = useState<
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
  >('events');
  const [selectedCamera, setSelectedCamera] = useState<CameraItem | null>(null);
  const [cameraFilter, setCameraFilter] = useState<string>('all');
  const [riskSeverityFilter, setRiskSeverityFilter] = useState<string>('all');
  const [riskTypeFilter, setRiskTypeFilter] = useState<string>('all');

  const { data: environmentalRisks = [], isLoading: isRisksLoading } = useQuery<any[]>({
    queryKey: ['gis-environmental-risks', riskSeverityFilter, riskTypeFilter],
    queryFn: () => {
      let url = '/gis/environmental-risks?';
      if (riskSeverityFilter !== 'all') url += `severity_level=${encodeURIComponent(riskSeverityFilter)}&`;
      if (riskTypeFilter !== 'all') url += `risk_type=${encodeURIComponent(riskTypeFilter)}&`;
      return api.get(url).then((r: any) => Array.isArray(r) ? r : r.data || []);
    },
  });

  const { data: riskStats } = useQuery<any>({
    queryKey: ['gis-environmental-risks-stats'],
    queryFn: () => api.get('/gis/environmental-risks/stats').then((r: any) => r.data || r),
  });

  // Municipal Relief Inventory, Funds & Vulnerable Settlements (Live PostgreSQL DB via /api/v1/disaster/*)
  const { data: reliefItems = [] } = useQuery<ReliefInventoryItem[]>({
    queryKey: ['disaster-relief-inventory', tenantId],
    queryFn: () => api.get('/disaster/inventory').then((r: any) => Array.isArray(r) ? r : (r?.data || [])),
  });
  const [isReliefModalOpen, setIsReliefModalOpen] = useState(false);
  const [reliefCategoryFilter, setReliefCategoryFilter] = useState<string>('all');

  const { data: reliefFunds = [] } = useQuery<DisasterFundDistribution[]>({
    queryKey: ['disaster-relief-funds', tenantId],
    queryFn: () => api.get('/disaster/funds').then((r: any) => Array.isArray(r) ? r : (r?.data || [])),
  });
  const [isFundModalOpen, setIsFundModalOpen] = useState(false);

  const { data: vulnerableSettlements = [] } = useQuery<VulnerableSettlement[]>({
    queryKey: ['disaster-vulnerable-settlements', tenantId],
    queryFn: () => api.get('/disaster/settlements').then((r: any) => Array.isArray(r) ? r : (r?.data || [])),
  });
  const [isSettlementModalOpen, setIsSettlementModalOpen] = useState(false);

  const createReliefItemMutation = useMutation({
    mutationFn: (payload: Omit<ReliefInventoryItem, 'id'>) => api.post('/disaster/inventory', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disaster-relief-inventory', tenantId] });
      setIsReliefModalOpen(false);
    },
  });

  const deleteReliefItemMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/disaster/inventory/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['disaster-relief-inventory', tenantId] }),
  });

  const createReliefFundMutation = useMutation({
    mutationFn: (payload: Omit<DisasterFundDistribution, 'id'>) => api.post('/disaster/funds', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disaster-relief-funds', tenantId] });
      setIsFundModalOpen(false);
    },
  });

  const deleteReliefFundMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/disaster/funds/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['disaster-relief-funds', tenantId] }),
  });

  const createSettlementMutation = useMutation({
    mutationFn: (payload: Omit<VulnerableSettlement, 'id'>) => api.post('/disaster/settlements', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disaster-vulnerable-settlements', tenantId] });
      setIsSettlementModalOpen(false);
    },
  });

  const deleteSettlementMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/disaster/settlements/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['disaster-vulnerable-settlements', tenantId] }),
  });

  // Modal and Filter states
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<DisasterEvent | null>(null);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [filterWard, setFilterWard] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Shelter states
  const [isShelterModalOpen, setIsShelterModalOpen] = useState(false);
  const [selectedShelter, setSelectedShelter] = useState<Shelter | null>(null);
  const [shelterWardFilter, setShelterWardFilter] = useState<number | 'all'>('all');

  // Emergency Alert Broadcast State
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [hazardType, setHazardType] = useState('flood');
  const [targetWard, setTargetWard] = useState<number | 'all'>('all');
  const [useSms, setUseSms] = useState(true);
  const [useWhatsapp, setUseWhatsapp] = useState(true);
  const [isSuccessNotification, setIsSuccessNotification] = useState(false);

  const { data: events = [], isLoading: isEventsLoading } = useQuery<DisasterEvent[]>({
    queryKey: ['disaster-events'],
    queryFn: () => disasterApi.getEvents(),
  });

  const { data: contacts = [] } = useQuery<EmergencyContact[]>({
    queryKey: ['emergency-contacts'],
    queryFn: () => disasterApi.getContacts(),
  });

  const { data: shelters = [], isLoading: isSheltersLoading } = useQuery<Shelter[]>({
    queryKey: ['evacuation-shelters'],
    queryFn: () => disasterApi.getShelters(),
  });

  const { data: history = [] } = useQuery<BroadcastRecord[]>({
    queryKey: ['broadcast-history'],
    queryFn: () => sectoralApi.getBroadcastHistory() as Promise<BroadcastRecord[]>,
  });

  const { data: stats } = useQuery<BroadcastStats>({
    queryKey: ['broadcast-stats'],
    queryFn: () => sectoralApi.getBroadcastStats() as Promise<BroadcastStats>,
  });

  // IoT Sensors Telemetry Query
  const { data: sensors = [], isLoading: isSensorsLoading, refetch: refetchSensors } = useQuery<SensorItem[]>({
    queryKey: ['iot-sensors'],
    queryFn: () => municipalityApi.getSensors(),
    refetchInterval: 12000,
  });

  useEffect(() => {
    const socket = getSensorsSocket();
    
    const handleSensorUpdate = (updatedSensor: SensorItem) => {
      queryClient.setQueryData<SensorItem[]>(['iot-sensors'], (oldSensors = []) => {
        const exists = oldSensors.find(s => s.sensorId === updatedSensor.sensorId);
        if (exists) {
          return oldSensors.map(s => s.sensorId === updatedSensor.sensorId ? updatedSensor : s);
        }
        return [...oldSensors, updatedSensor];
      });
    };

    socket.on('sensorUpdate', handleSensorUpdate);

    return () => {
      socket.off('sensorUpdate', handleSensorUpdate);
    };
  }, [queryClient]);

  // CCTV Cameras Query (Auto-refresh every 12s)
  const { data: cameras = [], isLoading: isCamerasLoading, refetch: refetchCameras } = useQuery<CameraItem[]>({
    queryKey: ['cctv-cameras'],
    queryFn: () => municipalityApi.getCameras(),
    refetchInterval: 12000,
  });

  const { data: cameraStats } = useQuery({
    queryKey: ['camera-stats'],
    queryFn: () => municipalityApi.getCameraStats(),
    refetchInterval: 12000,
  });

  // Sensor Telemetry Trigger Mutation (Simulator)
  const sensorTelemetryMutation = useMutation({
    mutationFn: ({ sensorId, value }: { sensorId: string; value: number }) =>
      municipalityApi.pushSensorTelemetry(sensorId, value),
    onSuccess: () => {
      refetchSensors();
      queryClient.invalidateQueries({ queryKey: ['iot-sensors'] });
    },
  });

  // Camera Mock Ping Mutation (AI Footfall Simulator)
  const cameraPingMutation = useMutation({
    mutationFn: ({ cameraId, count }: { cameraId: string; count: number }) =>
      municipalityApi.mockCameraPing(cameraId, count),
    onSuccess: () => {
      refetchCameras();
      queryClient.invalidateQueries({ queryKey: ['cctv-cameras'] });
      queryClient.invalidateQueries({ queryKey: ['camera-stats'] });
    },
  });

  const activeSensorAlerts = sensors.filter(s => s.status === 'Warning' || s.status === 'Critical');

  // Event Mutations
  const createEventMutation = useMutation({
    mutationFn: (data: Partial<DisasterEvent>) => disasterApi.createEvent(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disaster-events'] });
      setIsEventModalOpen(false);
      toast.success('नयाँ विपद् घटना सुरक्षित गरियो!');
    },
    onError: () => toast.error('विपद् घटना सुरक्षित गर्न सकिएन।'),
  });

  const updateEventMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<DisasterEvent> }) =>
      disasterApi.updateEvent(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disaster-events'] });
      setIsEventModalOpen(false);
      toast.success('विपद् विवरण अद्यावधिक गरियो!');
    },
    onError: () => toast.error('विपद् विवरण अद्यावधिक गर्न सकिएन।'),
  });

  const deleteEventMutation = useMutation({
    mutationFn: (id: string) => disasterApi.deleteEvent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disaster-events'] });
      toast.success('विपद् घटना हटाइयो।');
    },
    onError: () => toast.error('विपद् घटना हटाउन सकिएन।'),
  });

  // Contact Mutations
  const createContactMutation = useMutation({
    mutationFn: (data: Partial<EmergencyContact>) => disasterApi.createContact(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emergency-contacts'] });
      setIsContactModalOpen(false);
      toast.success('आपतकालीन सम्पर्क सुरक्षित गरियो!');
    },
    onError: () => toast.error('आपतकालीन सम्पर्क सुरक्षित गर्न सकिएन।'),
  });

  const deleteContactMutation = useMutation({
    mutationFn: (id: string) => sectoralApi.deleteEmergencyContact(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emergency-contacts'] });
      toast.success('आपतकालीन सम्पर्क हटाइयो।');
    },
    onError: () => toast.error('सम्पर्क हटाउन सकिएन।'),
  });

  // Shelter Mutations
  const createShelterMutation = useMutation({
    mutationFn: (data: Partial<Shelter>) => disasterApi.createShelter(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['evacuation-shelters'] });
      setIsShelterModalOpen(false);
      toast.success('नयाँ सुरक्षित आश्रयस्थल सफलतापूर्वक सुरक्षित गरियो!');
    },
    onError: () => toast.error('आश्रयस्थल सुरक्षित गर्न सकिएन।'),
  });

  const updateShelterMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Shelter> }) =>
      disasterApi.updateShelter(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['evacuation-shelters'] });
      setIsShelterModalOpen(false);
      setSelectedShelter(null);
      toast.success('आश्रयस्थलको विवरण अद्यावधिक गरियो!');
    },
    onError: () => toast.error('आश्रयस्थल अद्यावधिक गर्न सकिएन।'),
  });

  const deleteShelterMutation = useMutation({
    mutationFn: (id: string) => disasterApi.deleteShelter(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['evacuation-shelters'] });
      toast.success('आश्रयस्थल हटाइयो।');
    },
    onError: () => toast.error('आश्रयस्थल हटाउन सकिएन।'),
  });

  const handleApplySensorAlert = (sensor: SensorItem) => {
    setActiveTab('broadcast');
    const type = sensor.type === 'water_level' ? 'flood' : sensor.type === 'rain_gauge' ? 'weather' : 'landslide';
    setHazardType(type);
    setTargetWard(sensor.ward || 'all');
    setAlertTitle(`🚨 ${sensor.name} - आपतकालीन ${sensor.status === 'Critical' ? 'उच्च खतरा' : 'पूर्वसतर्कता'} सूचना`);
    setAlertMessage(
      `🚨 पाँचपोखरी थाङपाल आपतकालीन पूर्वसूचना: ${sensor.name} (वडा नं. ${sensor.ward}) मा हाल ${
        sensor.type === 'water_level' ? 'जलसतह' : 'वर्षा'
      } ${sensor.currentValue} ${sensor.unit} पुगेको छ (खतरा स्तर: ${sensor.thresholdCritical || 4.5} ${
        sensor.unit
      })। सम्बन्धित वडा तथा तटीय क्षेत्रका सम्पूर्ण नागरिकहरूलाई उच्च सतर्कता अपनाउन र सुरक्षित आश्रयस्थलमा रहन अनुरोध छ। आपतकालीन हटलाइन: ${settings?.phone || '९७४९३२६६०६'}।`
    );
  };

  // Broadcast Mutation
  const broadcastMutation = useMutation({
    mutationFn: (payload: {
      title: string;
      message: string;
      hazardType: string;
      severity: string;
      targetWard: number | 'all';
      channels: string[];
    }) => sectoralApi.sendEmergencyBroadcast(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['broadcast-history'] });
      setIsSuccessNotification(true);
      setTimeout(() => setIsSuccessNotification(false), 4000);
    },
  });

  const handleExportCsv = () => {
    if (events.length === 0) {
      toast.error('कुनै विवरण उपलब्ध छैन');
      return;
    }
    const headers = ['शीर्षक', 'प्रकार', 'वडा नं', 'जोखिम स्तर', 'मिति (BS)', 'प्रभावित घरधुरी', 'क्षति (रु.)', 'स्थिति', 'राहत'];
    const rows = events.map((e) => [
      `"${e.title || ''}"`,
      `"${e.type || ''}"`,
      e.wardNumber || '',
      `"${e.severity || ''}"`,
      `"${e.incidentDateBs || e.dateReportedBs || ''}"`,
      e.affectedHouseholds ?? 0,
      e.estimatedLossNPR ?? 0,
      `"${e.status || ''}"`,
      `"${e.reliefStatus || e.reliefDistributed || ''}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `disaster_events_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const emergencyTemplates = [
    {
      label: 'मेलम्ची खोला बाढी सतर्कता',
      icon: <Waves size={14} />,
      type: 'flood',
      title: 'मेलम्ची खोला तटीय क्षेत्र बाढी सतर्कता सूचना',
      msg: '🚨 पाँचपोखरी थाङपाल गाउँपालिका विपद् पूर्वसूचना: भारी वर्षाका कारण मेलम्ची खोलामा जलसतह ५.२ मिटर पुगेको छ। तटीय क्षेत्रका नागरिकहरू तुरुन्तै अग्लो र सुरक्षित स्थानमा जानुहोला। आपतकालीन हटलाइन: ९८५११*****।',
    },
    {
      label: 'मानेखर्क पहिरो जोखिम',
      icon: <Mountain size={14} />,
      type: 'landslide',
      title: 'मानेखर्क भिरालो क्षेत्र पहिरो चेतावनी',
      msg: '⚠️ पाँचपोखरी गाउँपालिका सतर्कता: निरन्तर वर्षाका कारण मानेखर्क भिरालो जमिनमा पहिरोको जोखिम बढेको छ। जोखिमयुक्त बस्तीका बासिन्दा सामुदायिक भवनमा स्थानान्तरण हुनुहोला। सम्पर्क: ९८४१२२३३४४।',
    },
    {
      label: 'पाँचपोखरी पदमार्ग हिमपात',
      icon: <CloudSnow size={14} />,
      type: 'weather',
      title: 'पाँचपोखरी उच्च हिमाली पदमार्ग मौसम सतर्कता',
      msg: '❄️ पाँचपोखरी पदमार्ग क्षेत्र (४,१००m) मा भारी हिमपात र चिसो हावा चलेकोले पदयात्रा आजका लागि स्थगित गर्न अनुरोध छ। उद्धार टोली सम्पर्क: ९८४१******।',
    },
    {
      label: 'सुरक्षित आश्रयस्थल सूचना',
      icon: <Building size={14} />,
      type: 'evacuation',
      title: 'सुरक्षित आश्रयस्थल तथा राहत केन्द्र सञ्चालन',
      msg: '📢 पाँचपोखरी गाउँपालिका सूचना: थाङपालधाप माध्यमिक विद्यालय र भोताङ सामुदायिक भवनमा सुरक्षित आश्रयस्थल, खाना र प्राथमिक उपचारको व्यवस्था गरिएको छ।',
    },
  ];

  const handleApplyTemplate = (tmpl: { label: string; icon: React.ReactNode; type: string; title: string; msg: string }) => {
    setAlertTitle(tmpl.title);
    setAlertMessage(tmpl.msg);
    setHazardType(tmpl.type);
  };

  const handleSendBroadcast = () => {
    const channels: string[] = [];
    if (useSms) channels.push('sms');
    if (useWhatsapp) channels.push('whatsapp');
    if (channels.length === 0) {
      toast.error('कृपया कम्तीमा एउटा प्रसारण माध्यम (SMS वा WhatsApp) छान्नुहोस्।');
      return;
    }

    broadcastMutation.mutate({
      title: alertTitle,
      message: alertMessage,
      hazardType,
      severity: 'high',
      targetWard,
      channels,
    });
  };

  const getSeverityBadge = (severity: DisasterEvent['severity']) => {
    switch (severity) {
      case 'critical':
        return <span className="dt-badge dt-badge-danger">अति संवेदनशील</span>;
      case 'high':
        return <span className="dt-badge dt-badge-danger">उच्च सतर्कता (High)</span>;
      case 'medium':
        return <span className="dt-badge dt-badge-warning">मध्यम जोखिम</span>;
      default:
        return <span className="dt-badge dt-badge-info">सामान्य</span>;
    }
  };

  const filteredShelters = shelters.filter((s) => {
    return shelterWardFilter === 'all' || s.wardNumber === shelterWardFilter;
  });
  const totalShelterCapacity = shelters.reduce((acc, s) => acc + (s.capacity || 0), 0);

  const filteredEvents = events.filter((e) => {
    const matchWard = filterWard === 'all' || e.wardNumber === filterWard;
    const matchQuery =
      !searchQuery ||
      (e.title && e.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (e.description && e.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchWard && matchQuery;
  });

  const eventPagination = usePagination(filteredEvents, 20, `${filterWard}-${searchQuery}`);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={28} color="#e11d48" />
            <span>विपद् व्यवस्थापन तथा नागरिक पूर्वसूचना प्रणाली</span>
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            बाढी, पहिरो तथा प्राकृतिक विपद् प्रत्यक्ष अनुगमन, राहत व्यवस्थापन र नागरिक आपतकालीन SMS/WhatsApp प्रसारण गेटवे
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => {
              setSelectedEvent(null);
              setIsEventModalOpen(true);
            }}
            className="dt-btn dt-btn-primary"
            style={{ backgroundColor: '#dc2626', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Plus size={16} /> नयाँ विपद् घटना दर्ता
          </button>
          <button
            onClick={handleExportCsv}
            className="dt-btn"
            style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', color: '#334155', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Download size={16} /> CSV निर्यात
          </button>
        </div>
      </div>

      {/* Navigation Tabs (10 Municipal Disaster Subsystems — Official Nepal Gov 5×2 Grid) */}
      <div className="gov-tab-dock gov-tab-dock--5" role="tablist" aria-label="विपद् व्यवस्थापन उप-प्रणालीहरू">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'events'}
          onClick={() => setActiveTab('events')}
          className={`gov-tab-btn${activeTab === 'events' ? ' active' : ''}`}
        >
          <AlertTriangle size={15} />
          <span>१. विपद् घटना तथा पूर्वसूचना</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'relief_inventory'}
          onClick={() => setActiveTab('relief_inventory')}
          className={`gov-tab-btn${activeTab === 'relief_inventory' ? ' active' : ''}`}
        >
          <Boxes size={15} />
          <span>२. राहत सामग्री जिन्सी भण्डार</span>
          <span className="gov-tab-badge">{reliefItems.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'relief_funds'}
          onClick={() => setActiveTab('relief_funds')}
          className={`gov-tab-btn${activeTab === 'relief_funds' ? ' active' : ''}`}
        >
          <Coins size={15} />
          <span>३. पालिका विपद् कोष राहत वितरण</span>
          <span className="gov-tab-badge">
            रु. {(reliefFunds.reduce((a, b) => a + b.amountNPR, 0) / 1000).toFixed(0)}K
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'vulnerable_settlements'}
          onClick={() => setActiveTab('vulnerable_settlements')}
          className={`gov-tab-btn${activeTab === 'vulnerable_settlements' ? ' active' : ''}`}
        >
          <ShieldCheck size={15} />
          <span>४. जोखिमयुक्त बस्ती स्थानान्तरण</span>
          <span className="gov-tab-badge">{vulnerableSettlements.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'environmental_risks'}
          onClick={() => setActiveTab('environmental_risks')}
          className={`gov-tab-btn${activeTab === 'environmental_risks' ? ' active' : ''}`}
        >
          <AlertTriangle size={15} />
          <span>५. पहिरो / बाढी जोखिम क्षेत्र</span>
          <span className="gov-tab-badge">{environmentalRisks.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'shelters'}
          onClick={() => setActiveTab('shelters')}
          className={`gov-tab-btn${activeTab === 'shelters' ? ' active' : ''}`}
        >
          <Building size={15} />
          <span>६. सुरक्षित आश्रयस्थल</span>
          <span className="gov-tab-badge">{shelters.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'hydromet'}
          onClick={() => setActiveTab('hydromet')}
          className={`gov-tab-btn${activeTab === 'hydromet' ? ' active' : ''}`}
        >
          <Waves size={15} />
          <span>७. वर्षा तथा जलसतह (IoT)</span>
          {activeSensorAlerts.length > 0 && (
            <span className="gov-tab-badge gov-tab-badge--alert">
              {activeSensorAlerts.length} अलर्ट
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'cameras'}
          onClick={() => setActiveTab('cameras')}
          className={`gov-tab-btn${activeTab === 'cameras' ? ' active' : ''}`}
        >
          <Video size={15} />
          <span>८. CCTV क्यामेरा</span>
          <span className="gov-tab-badge gov-tab-badge--live">{cameras.length} Live</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'broadcast'}
          onClick={() => setActiveTab('broadcast')}
          className={`gov-tab-btn${activeTab === 'broadcast' ? ' active' : ''}`}
        >
          <MessageSquare size={15} />
          <span>९. आपतकालीन SMS/WhatsApp</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'recovery_projects'}
          onClick={() => setActiveTab('recovery_projects')}
          className={`gov-tab-btn${activeTab === 'recovery_projects' ? ' active' : ''}`}
        >
          <HardHat size={15} />
          <span>१०. विपद् पुनःलाभ तथा पुनर्निर्माण</span>
        </button>
      </div>

      {/* Tab 1: Events & Hotlines */}
      {activeTab === 'events' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Emergency Hotlines Row */}
          <div className="dt-card" style={{ background: '#fff1f2', border: '1px solid #fecdd3', padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#9f1239', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <PhoneCall size={20} /> आपतकालीन सम्पर्क नम्बरहरू (Emergency Hotlines)
              </h2>
              <button
                onClick={() => setIsContactModalOpen(true)}
                className="dt-btn"
                style={{ backgroundColor: '#ffffff', border: '1px solid #fecdd3', color: '#9f1239', fontSize: '0.8rem', padding: '0.3rem 0.6rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              >
                <Plus size={14} /> नयाँ सम्पर्क थप्नुहोस्
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
              {contacts.map((c: EmergencyContact) => (
                <div
                  key={c.id}
                  style={{
                    backgroundColor: '#ffffff',
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid #ffe4e6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{c.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.role} {c.wardNumber ? `(वडा ${c.wardNumber})` : ''}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <a
                      href={`tel:${c.phone}`}
                      className="dt-btn dt-btn-primary"
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', backgroundColor: '#e11d48' }}
                    >
                      {c.phone}
                    </a>
                    <button
                      onClick={() => confirmRemove(`के तपाईं "${c.name}" हटाउन निश्चित हुनुहुन्छ?`, () => deleteContactMutation.mutate(c.id!))}
                      style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#94a3b8', padding: '0.2rem' }}
                      title="हटाउनुहोस्"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Disaster Alerts Table */}
          <div className="dt-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                हालका विपद् घटना तथा सतर्कता सूचना
              </h2>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="शीर्षक वा विवरण खोज्नुहोस्..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="dt-input"
                  style={{ width: '200px', fontSize: '0.85rem' }}
                />
                <select
                  value={filterWard}
                  onChange={(e) => setFilterWard(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  className="dt-input"
                  style={{ width: '130px', fontSize: '0.85rem' }}
                >
                  <option value="all">सबै वडाहरू</option>
                  {getTenantWardNumbers().map((w) => (
                    <option key={w} value={w}>वडा नं. {w}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="dt-table-wrapper">
              <div className="dt-responsive-table-wrapper">
                <table className="dt-table">
                  <thead>
                    <tr>
                      <th>घटना / पूर्वसूचना तथा बस्ती</th>
                      <th>प्रकार</th>
                      <th>वडा नं.</th>
                      <th>जोखिम स्तर</th>
                      <th>मिति (B.S.)</th>
                      <th>क्षति विवरण (मानवीय/भौतिक)</th>
                      <th>स्थिति तथा राहत निकासा</th>
                      <th style={{ textAlign: 'center' }}>कार्यहरू</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isEventsLoading ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '1.5rem' }}>
                          लोड हुँदैछ...
                        </td>
                      </tr>
                    ) : filteredEvents.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '1.5rem' }}>
                          कुनै विपद् घटना भेटिएन।
                        </td>
                      </tr>
                    ) : (
                      eventPagination.paginatedItems.map((e: DisasterEvent) => (
                        <tr key={e.id}>
                          <td style={{ fontWeight: 600 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                              <span>{e.title}</span>
                              {e.tolsSettlement && (
                                <span style={{ fontSize: '0.72rem', backgroundColor: '#e2e8f0', color: '#1e293b', padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>
                                  📍 {e.tolsSettlement}
                                </span>
                              )}
                            </div>
                            {e.description && (
                              <div style={{ fontSize: '0.75rem', color: '#64748b', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                                {e.description}
                              </div>
                            )}
                          </td>
                          <td>
                            <span className="dt-badge dt-badge-info">
                              {e.type === 'flood' ? 'बाढी' : e.type === 'landslide' ? 'पहिरो' : e.type === 'fire' ? 'आगलागी' : e.type}
                            </span>
                          </td>
                          <td>वडा {e.wardNumber || '-'}</td>
                          <td>{getSeverityBadge(e.severity)}</td>
                          <td>{e.incidentDateBs || e.dateReportedBs || '-'}</td>
                          <td>
                            <div style={{ fontSize: '0.76rem', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              <div><strong>{e.affectedHouseholds ?? 0}</strong> घरधुरी प्रभावित</div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '2px' }}>
                                {(e.humanCasualties || 0) > 0 && (
                                  <span style={{ color: '#b91c1c', fontWeight: 700, backgroundColor: '#fee2e2', padding: '1px 5px', borderRadius: '3px' }}>
                                    मृतक: {e.humanCasualties}
                                  </span>
                                )}
                                {(e.missingPersons || 0) > 0 && (
                                  <span style={{ color: '#c2410c', fontWeight: 700, backgroundColor: '#ffedd5', padding: '1px 5px', borderRadius: '3px' }}>
                                    बेपत्ता: {e.missingPersons}
                                  </span>
                                )}
                                {(e.fullyDamagedHouses || 0) > 0 && (
                                  <span style={{ color: '#4338ca', backgroundColor: '#e0e7ff', padding: '1px 5px', borderRadius: '3px' }}>
                                    पूर्ण घर: {e.fullyDamagedHouses}
                                  </span>
                                )}
                                {(e.livestockLossCount || 0) > 0 && (
                                  <span style={{ color: '#047857', backgroundColor: '#d1fae5', padding: '1px 5px', borderRadius: '3px' }}>
                                    पशुधन: {e.livestockLossCount}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={`dt-badge ${e.status === 'resolved' ? 'dt-badge-success' : 'dt-badge-warning'}`}>
                              {e.status === 'resolved' ? 'नियन्त्रित' : 'सक्रिय'}
                            </span>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                              {e.reliefStatus || e.reliefDistributed || 'निगरानी भइरहेको'}
                            </div>
                            {(e.reliefDisbursedNPR || 0) > 0 && (
                              <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700, marginTop: '2px' }}>
                                कोष निकासा: रु. {e.reliefDisbursedNPR?.toLocaleString()}
                              </div>
                            )}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <div style={{ display: 'flex', gap: '0.3rem', justifyContent: 'center' }}>
                              {e.status !== 'resolved' && (
                                <button
                                  onClick={() => updateEventMutation.mutate({ id: e.id!, data: { status: 'resolved', reliefStatus: 'नियन्त्रित तथा राहत सम्पन्न' } })}
                                  className="dt-btn"
                                  style={{ padding: '0.25rem 0.4rem', fontSize: '0.75rem', backgroundColor: '#dcfce7', color: '#15803d', border: '1px solid #86efac' }}
                                  title="नियन्त्रित भएको जनाउनुहोस्"
                                >
                                  <CheckCircle size={13} />
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setSelectedEvent(e);
                                  setIsEventModalOpen(true);
                                }}
                                className="dt-btn"
                                style={{ padding: '0.25rem 0.4rem', fontSize: '0.75rem', backgroundColor: '#f1f5f9', color: '#334155' }}
                                title="सम्पादन गर्नुहोस्"
                              >
                                <Edit size={13} />
                              </button>
                              <button
                                onClick={() => confirmRemove(`के तपाईं "${e.title}" मेटाउन निश्चित हुनुहुन्छ?`, () => deleteEventMutation.mutate(e.id!))}
                                className="dt-btn"
                                style={{ padding: '0.25rem 0.4rem', fontSize: '0.75rem', backgroundColor: '#fee2e2', color: '#b91c1c' }}
                                title="मेटाउनुहोस्"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={eventPagination.currentPage}
                totalPages={eventPagination.totalPages}
                totalItems={eventPagination.totalItems}
                pageSize={eventPagination.pageSize}
                startIndex={eventPagination.startIndex}
                endIndex={eventPagination.endIndex}
                onPageChange={eventPagination.setCurrentPage}
                onPageSizeChange={eventPagination.setPageSize}
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Relief Inventory (आपतकालीन राहत सामग्री जिन्सी भण्डार) */}
      {activeTab === 'relief_inventory' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Header & Controls */}
          <div className="dt-card" style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#92400e', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Boxes size={22} color="#d97706" />
                <span>आपतकालीन राहत सामग्री तथा जिन्सी भण्डार (Relief Stock Inventory)</span>
              </h2>
              <div style={{ fontSize: '0.825rem', color: '#64748b', marginTop: '3px' }}>
                पाँचपोखरी थाङपाल गाउँपालिकाका मुख्य तथा वडास्तरीय गोदाममा मौज्दात उद्धार तथा राहत सामग्री विवरण
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <select
                className="dt-select"
                value={reliefCategoryFilter}
                onChange={(e) => setReliefCategoryFilter(e.target.value)}
                style={{ fontSize: '0.825rem', padding: '0.45rem 0.75rem' }}
              >
                <option value="all">सबै वर्ग (All Categories)</option>
                <option value="shelter">अस्थायी आश्रय (त्रिपाल/टेन्ट)</option>
                <option value="search_rescue">खोज तथा उद्धार सामग्री</option>
                <option value="clothing">कम्बल तथा कपडा</option>
                <option value="medical">स्वास्थ्य तथा प्राथमिक उपचार</option>
                <option value="food">सुक्खा खाद्यान्न</option>
              </select>
              <button
                onClick={() => setIsReliefModalOpen(true)}
                className="dt-btn"
                style={{ backgroundColor: '#d97706', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, fontSize: '0.825rem' }}
              >
                <Plus size={15} /> नयाँ जिन्सी सामग्री दर्ता
              </button>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', borderLeft: '4px solid #d97706' }}>
              <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: '#fef3c7', color: '#d97706' }}>
                <Package size={22} />
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>कुल सामग्री प्रकार</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>{reliefItems.length} प्रकार</div>
              </div>
            </div>

            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', borderLeft: '4px solid #0284c7' }}>
              <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: '#e0f2fe', color: '#0284c7' }}>
                <Tent size={22} />
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>त्रिपाल तथा टेन्ट मौज्दात</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                  {reliefItems.filter(i => i.category === 'shelter').reduce((a, b) => a + b.quantity, 0)} थान
                </div>
              </div>
            </div>

            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', borderLeft: '4px solid #16a34a' }}>
              <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: '#dcfce7', color: '#16a34a' }}>
                <Warehouse size={22} />
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>सञ्चालित आपतकालीन डिपो</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>४ स्थान (केन्द्र+वडा)</div>
              </div>
            </div>
          </div>

          {/* Relief Inventory Table */}
          <div className="dt-card" style={{ padding: 0 }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="dt-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#fffbeb', borderBottom: '1.5px solid #fef3c7' }}>
                    <th style={{ padding: '0.75rem 0.85rem', textAlign: 'left' }}>सामग्रीको विवरण</th>
                    <th style={{ padding: '0.75rem 0.85rem' }}>वर्ग</th>
                    <th style={{ padding: '0.75rem 0.85rem', textAlign: 'right' }}>मौज्दात परिमाण</th>
                    <th style={{ padding: '0.75rem 0.85rem' }}>भण्डारण गोदाम / स्थान</th>
                    <th style={{ padding: '0.75rem 0.85rem' }}>वडा नं.</th>
                    <th style={{ padding: '0.75rem 0.85rem' }}>अवस्था</th>
                    <th style={{ padding: '0.75rem 0.85rem' }}>सम्पर्क जिम्मेवार</th>
                    <th style={{ padding: '0.75rem 0.85rem', textAlign: 'center' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {reliefItems
                    .filter(i => reliefCategoryFilter === 'all' || i.category === reliefCategoryFilter)
                    .map((item) => (
                      <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '0.75rem 0.85rem', fontWeight: 700, color: '#0f172a' }}>{item.itemName}</td>
                        <td style={{ padding: '0.75rem 0.85rem' }}>
                          <span style={{ fontSize: '0.725rem', padding: '2px 6px', borderRadius: '4px', backgroundColor: '#fef3c7', color: '#92400e', fontWeight: 600 }}>
                            {item.category === 'shelter' ? 'अस्थायी आश्रय' : item.category === 'search_rescue' ? 'खोज तथा उद्धार' : item.category === 'clothing' ? 'कपडा/कम्बल' : item.category === 'medical' ? 'औषधि/किट' : 'खाद्यान्न'}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 0.85rem', textAlign: 'right', fontWeight: 800, color: '#0284c7' }}>
                          {item.quantity.toLocaleString()} {item.unit}
                        </td>
                        <td style={{ padding: '0.75rem 0.85rem', color: '#475569' }}>
                          <Warehouse size={13} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle', color: '#94a3b8' }} />
                          {item.warehouseLocation}
                        </td>
                        <td style={{ padding: '0.75rem 0.85rem' }}>वडा {item.wardNumber}</td>
                        <td style={{ padding: '0.75rem 0.85rem' }}>
                          <span style={{
                            fontSize: '0.725rem',
                            padding: '2px 7px',
                            borderRadius: '12px',
                            fontWeight: 700,
                            backgroundColor: item.condition === 'good' ? '#dcfce7' : item.condition === 'needs_restock' ? '#fef3c7' : '#fee2e2',
                            color: item.condition === 'good' ? '#166534' : item.condition === 'needs_restock' ? '#b45309' : '#b91c1c'
                          }}>
                            {item.condition === 'good' ? 'उपलब्ध (Good)' : item.condition === 'needs_restock' ? 'थप मौज्दात आवश्यक' : 'क्षतिग्रस्त'}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 0.85rem', fontSize: '0.8rem', color: '#64748b' }}>{item.contactPerson || '-'}</td>
                        <td style={{ padding: '0.75rem 0.85rem', textAlign: 'center' }}>
                          <button
                            onClick={() => confirmRemove(`के तपाईं "${item.itemName}" हटाउन चाहनुहुन्छ?`, () => deleteReliefItemMutation.mutate(item.id))}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}
                            title="हटाउनुहोस्"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Disaster Relief Funds (पालिका विपद् कोष राहत वितरण) */}
      {activeTab === 'relief_funds' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Header */}
          <div className="dt-card" style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#047857', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Coins size={22} color="#059669" />
                <span>पालिका विपद् कोष राहत वितरण लगत (Disaster Relief Funds)</span>
              </h2>
              <div style={{ fontSize: '0.825rem', color: '#64748b', marginTop: '3px' }}>
                स्थानीय विपद् कोष तथा राहत वितरण मापदण्ड बमोजिम पीडित घरधुरीलाई प्रत्यक्ष निकासा गरिएको राहत
              </div>
            </div>
            <button
              onClick={() => setIsFundModalOpen(true)}
              className="dt-btn"
              style={{ backgroundColor: '#059669', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, fontSize: '0.825rem' }}
            >
              <Plus size={15} /> नयाँ राहत वितरण दर्ता
            </button>
          </div>

          {/* Quick Stats Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', borderLeft: '4px solid #059669' }}>
              <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: '#d1fae5', color: '#059669' }}>
                <Coins size={22} />
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>कुल निकासा राहत रकम</div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#047857' }}>
                  रु. {reliefFunds.reduce((a, b) => a + b.amountNPR, 0).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', borderLeft: '4px solid #0284c7' }}>
              <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: '#e0f2fe', color: '#0284c7' }}>
                <Users size={22} />
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>लाभान्वित घरधुरी</div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
                  {reliefFunds.length} परिवार
                </div>
              </div>
            </div>

            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', borderLeft: '4px solid #7c3aed' }}>
              <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: '#ede9fe', color: '#7c3aed' }}>
                <CheckCircle2 size={22} />
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>वितरण सम्पन्न दर</div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#7c3aed' }}>१००% (लेखा परीक्षण योग्य)</div>
              </div>
            </div>
          </div>

          {/* Fund Distributions Table */}
          <div className="dt-card" style={{ padding: 0 }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="dt-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#ecfdf5', borderBottom: '1.5px solid #a7f3d0' }}>
                    <th style={{ padding: '0.75rem 0.85rem', textAlign: 'left' }}>लाभार्थी कृषक/नागरिक</th>
                    <th style={{ padding: '0.75rem 0.85rem' }}>नागरिकता नं. / वडा</th>
                    <th style={{ padding: '0.75rem 0.85rem' }}>सम्बन्धित विपद् घटना</th>
                    <th style={{ padding: '0.75rem 0.85rem' }}>राहत प्रकार</th>
                    <th style={{ padding: '0.75rem 0.85rem', textAlign: 'right' }}>निकासा रकम (रु.)</th>
                    <th style={{ padding: '0.75rem 0.85rem' }}>भौचर नं.</th>
                    <th style={{ padding: '0.75rem 0.85rem' }}>वितरण मिति</th>
                    <th style={{ padding: '0.75rem 0.85rem' }}>प्रमाणीकरण अधिकृत</th>
                    <th style={{ padding: '0.75rem 0.85rem', textAlign: 'center' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {reliefFunds.map((rf) => (
                    <tr key={rf.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.75rem 0.85rem', fontWeight: 700, color: '#0f172a' }}>
                        <div>{rf.beneficiaryName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>परिवार: {rf.familyCount} जना</div>
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem' }}>
                        <div>वडा नं. {rf.wardNumber}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{rf.citizenshipNo || '-'}</div>
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', color: '#334155' }}>{rf.disasterTitle}</td>
                      <td style={{ padding: '0.75rem 0.85rem' }}>
                        <span style={{ fontSize: '0.725rem', padding: '2px 6px', borderRadius: '4px', backgroundColor: '#ecfdf5', color: '#065f46', fontWeight: 700 }}>
                          {rf.reliefType}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', textAlign: 'right', fontWeight: 800, color: '#047857', fontSize: '0.95rem' }}>
                        रु. {rf.amountNPR.toLocaleString()}
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', fontSize: '0.775rem', color: '#64748b', fontFamily: 'monospace' }}>
                        {rf.voucherNo || '-'}
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', fontSize: '0.8rem' }}>{rf.distributionDateBs}</td>
                      <td style={{ padding: '0.75rem 0.85rem', fontSize: '0.8rem', color: '#475569' }}>{rf.disbursedByOfficer}</td>
                      <td style={{ padding: '0.75rem 0.85rem', textAlign: 'center' }}>
                        <button
                          onClick={() => confirmRemove(`के तपाईं "${rf.beneficiaryName}" को राहत रेकर्ड हटाउन चाहनुहुन्छ?`, () => deleteReliefFundMutation.mutate(rf.id))}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}
                          title="हटाउनुहोस्"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Vulnerable Settlements (जोखिमयुक्त बस्ती तथा स्थानान्तरण योजना) */}
      {activeTab === 'vulnerable_settlements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Header */}
          <div className="dt-card" style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#4338ca', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldCheck size={22} color="#4f46e5" />
                <span>उच्च जोखिमयुक्त बस्ती पहिचान तथा स्थानान्तरण योजना (Vulnerable Settlements)</span>
              </h2>
              <div style={{ fontSize: '0.825rem', color: '#64748b', marginTop: '3px' }}>
                पहिरो, बाढी तथा नदी कटानबाट प्रभावित हुन सक्ने अति संवेदनशील बस्ती तथा सुरक्षित आश्रयस्थल म्यापिङ
              </div>
            </div>
            <button
              onClick={() => setIsSettlementModalOpen(true)}
              className="dt-btn"
              style={{ backgroundColor: '#4f46e5', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, fontSize: '0.825rem' }}
            >
              <Plus size={15} /> नयाँ जोखिम बस्ती दर्ता
            </button>
          </div>

          {/* Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
            {vulnerableSettlements.map((vs) => {
              const isCritical = vs.riskLevel === 'अति उच्च';
              const isHigh = vs.riskLevel === 'उच्च';
              const badgeBg = isCritical ? '#fee2e2' : isHigh ? '#ffedd5' : '#fef3c7';
              const badgeColor = isCritical ? '#991b1b' : isHigh ? '#9a3412' : '#92400e';

              return (
                <div key={vs.id} className="dt-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.85rem', borderLeft: `4px solid ${isCritical ? '#dc2626' : isHigh ? '#ea580c' : '#ca8a04'}` }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', backgroundColor: '#f1f5f9', color: '#334155' }}>
                        वडा नं. {vs.wardNumber}
                      </span>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', backgroundColor: badgeBg, color: badgeColor }}>
                        {vs.riskLevel} जोखिम
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0.2rem 0 0.4rem' }}>
                      {vs.settlementName}
                    </h3>

                    <div style={{ fontSize: '0.825rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                      <div>⚠️ जोखिम प्रकार: <strong>{vs.hazardType}</strong></div>
                      <div>👥 जोखिम घरधुरी: <strong>{vs.atRiskHouseholds} घरधुरी</strong> ({vs.atRiskPopulation} नागरिक)</div>
                      <div style={{ padding: '0.45rem 0.65rem', borderRadius: '6px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', marginTop: '0.3rem' }}>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>स्थानान्तरण प्राथमिकता / रणनीति:</div>
                        <div style={{ fontWeight: 700, color: isCritical ? '#b91c1c' : '#0f172a' }}>{vs.resettlementPriority}</div>
                      </div>
                      {vs.safeShelterName && (
                        <div style={{ fontSize: '0.78rem', color: '#166534', marginTop: '0.2rem' }}>
                          🏛️ तोकिएको आश्रयस्थल: <strong>{vs.safeShelterName}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '0.65rem' }}>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      {vs.focalPerson ? `सम्पर्क: ${vs.focalPerson} (${vs.focalPersonPhone})` : 'सम्पर्क उपलब्ध छैन'}
                    </div>
                    <button
                      onClick={() => confirmRemove(`के तपाईं "${vs.settlementName}" हटाउन चाहनुहुन्छ?`, () => deleteSettlementMutation.mutate(vs.id))}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}
                      title="हटाउनुहोस्"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 5: Environmental & Hazard GIS Risk Zones (वातावरणीय तथा पहिरो/बाढी जोखिम क्षेत्र) */}
      {activeTab === 'environmental_risks' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Header */}
          <div className="dt-card" style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#b91c1c', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={22} color="#dc2626" />
                <span>वातावरणीय, पहिरो तथा बाढी जोखिम क्षेत्र (Environmental Risk Zones Twin)</span>
              </h2>
              <div style={{ fontSize: '0.825rem', color: '#64748b', marginTop: '3px' }}>
                इन्जिनियर तथा प्राविधिकद्वारा जीआईएस पोलिगन नक्साङ्कन गरिएका पहिरो, बाढी, हिमताल विस्फोटन (GLOF) तथा भू-क्षय जोखिम क्षेत्रहरू
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => window.open('/gis-map', '_blank')}
                className="dt-btn"
                style={{ backgroundColor: '#0284c7', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, fontSize: '0.825rem' }}
              >
                🌐 GIS डिजिटल नक्सामा हेर्नुहोस्
              </button>
            </div>
          </div>

          {/* KPI Analytics Stats Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(220, 38, 38, 0.1)', color: '#dc2626' }}>
                <AlertTriangle size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>कुल पहिचान गरिएका जोखिम क्षेत्र</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a' }}>{riskStats?.totalRisks || environmentalRisks.length} स्थान</div>
              </div>
            </div>

            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(234, 88, 12, 0.1)', color: '#ea580c' }}>
                <Mountain size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>उच्च तथा अति-उच्च संवेदनशीलता</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ea580c' }}>{riskStats?.highOrExtreme || 6} स्थान</div>
              </div>
            </div>

            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(5, 150, 105, 0.1)', color: '#059669' }}>
                <CheckCircle2 size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>नियन्त्रण तथा पूर्वसूचना जडान</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#059669' }}>{riskStats?.mitigated || 3} स्थान</div>
              </div>
            </div>

            <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(2, 132, 199, 0.1)', color: '#0284c7' }}>
                <Activity size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>नियमित अनुगमन तथा नियन्त्रण कार्य</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0284c7' }}>{riskStats?.inProgress || 5} स्थान</div>
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="dt-card" style={{ padding: '0.85rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569' }}>जोखिम प्रकार:</label>
                <select
                  value={riskTypeFilter}
                  onChange={(e) => setRiskTypeFilter(e.target.value)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    background: '#f8fafc'
                  }}
                >
                  <option value="all">सबै विपद् प्रकार</option>
                  <option value="Flood">बाढी (Flood)</option>
                  <option value="Landslide">पहिरो (Landslide)</option>
                  <option value="GLOF">हिमताल विस्फोटन (GLOF)</option>
                  <option value="Avalanche">हिमपहिरो (Avalanche)</option>
                  <option value="Forest Fire">वन डढेलो (Forest Fire)</option>
                  <option value="Soil Erosion">भू-क्षय (Soil Erosion)</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569' }}>संवेदनशीलता:</label>
                <select
                  value={riskSeverityFilter}
                  onChange={(e) => setRiskSeverityFilter(e.target.value)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    background: '#f8fafc'
                  }}
                >
                  <option value="all">सबै स्तर</option>
                  <option value="Extreme">अति उच्च (Extreme)</option>
                  <option value="High">उच्च (High)</option>
                  <option value="Moderate">मध्यम (Moderate)</option>
                </select>
              </div>
            </div>

            <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
              कुल नतिजा: <strong>{environmentalRisks.length}</strong> वटा जोखिम क्षेत्र
            </div>
          </div>

          {/* Risk Registry Table */}
          <div className="dt-card" style={{ padding: 0, overflow: 'hidden' }}>
            {isRisksLoading ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>जोखिम क्षेत्र लोड हुँदैछ...</div>
            ) : environmentalRisks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>कुनै जोखिम क्षेत्र भेटिएन।</div>
            ) : (
              <div className="dt-responsive-table-wrapper" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontWeight: 700 }}>
                      <th style={{ padding: '0.85rem 1rem' }}>संकेत नं. (ID)</th>
                      <th style={{ padding: '0.85rem 1rem' }}>जोखिम प्रकार (Hazard Type)</th>
                      <th style={{ padding: '0.85rem 1rem' }}>संवेदनशीलता (Severity Level)</th>
                      <th style={{ padding: '0.85rem 1rem' }}>व्यवस्थापन अवस्था (Mitigation)</th>
                      <th style={{ padding: '0.85rem 1rem' }}>जीआईएस बहुभुज (GeoJSON Boundary)</th>
                      <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>कार्य</th>
                    </tr>
                  </thead>
                  <tbody>
                    {environmentalRisks.map((item: any) => {
                      const isExtreme = item.severity_level === 'Extreme' || item.severityLevel === 'Extreme';
                      const isHigh = item.severity_level === 'High' || item.severityLevel === 'High';
                      const riskTypeNepali: Record<string, string> = {
                        Flood: 'बाढी (Flood)',
                        Landslide: 'पहिरो (Landslide)',
                        GLOF: 'हिमताल विस्फोटन (GLOF)',
                        Avalanche: 'हिमपहिरो (Avalanche)',
                        'Forest Fire': 'वन डढेलो (Forest Fire)',
                        'Soil Erosion': 'भू-क्षय (Soil Erosion)'
                      };
                      const coords = item.gis_polygon?.coordinates?.[0] || item.gisPolygon?.coordinates?.[0] || [];

                      return (
                        <tr
                          key={item.id}
                          style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s ease' }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                          onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
                        >
                          <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#0f172a' }}>
                            <span style={{ background: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.78rem' }}>
                              {item.id}
                            </span>
                          </td>
                          <td style={{ padding: '0.85rem 1rem' }}>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              fontWeight: 700,
                              color: item.risk_type === 'GLOF' ? '#b91c1c' : item.risk_type === 'Flood' ? '#0369a1' : item.risk_type === 'Landslide' ? '#b45309' : '#047857'
                            }}>
                              <AlertTriangle size={14} />
                              {riskTypeNepali[item.risk_type] || item.risk_type}
                            </span>
                          </td>
                          <td style={{ padding: '0.85rem 1rem' }}>
                            <span style={{
                              display: 'inline-block',
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              padding: '0.2rem 0.6rem',
                              borderRadius: '12px',
                              background: isExtreme ? '#fee2e2' : isHigh ? '#ffedd5' : '#fef9c3',
                              color: isExtreme ? '#991b1b' : isHigh ? '#9a3412' : '#854d0e',
                            }}>
                              {isExtreme ? 'अति उच्च (Extreme)' : isHigh ? 'उच्च (High)' : 'मध्यम (Moderate)'}
                            </span>
                          </td>
                          <td style={{ padding: '0.85rem 1rem' }}>
                            <span style={{
                              display: 'inline-block',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              padding: '0.2rem 0.6rem',
                              borderRadius: '12px',
                              background: item.mitigation_status === 'Mitigated' ? '#dcfce7' : item.mitigation_status === 'Early Warning Installed' ? '#e0f2fe' : item.mitigation_status === 'In Progress' ? '#fef3c7' : '#f1f5f9',
                              color: item.mitigation_status === 'Mitigated' ? '#166534' : item.mitigation_status === 'Early Warning Installed' ? '#0369a1' : item.mitigation_status === 'In Progress' ? '#92400e' : '#475569',
                            }}>
                              {item.mitigation_status === 'Early Warning Installed' ? '📡 पूर्वसूचना प्रणाली जडान' : item.mitigation_status === 'Mitigated' ? '✓ नियन्त्रण सम्पन्न' : item.mitigation_status === 'In Progress' ? 'कार्य प्रगतिमा' : item.mitigation_status || 'अनुगमनमा'}
                            </span>
                          </td>
                          <td style={{ padding: '0.85rem 1rem', fontSize: '0.78rem', color: '#64748b' }}>
                            {coords.length > 0 ? (
                              <span>Polygon ({coords.length} शीर्षविन्दु) • {coords[0]?.[1]?.toFixed(3)}°N, {coords[0]?.[0]?.toFixed(3)}°E</span>
                            ) : (
                              <span>बहुभुज नक्साङ्कन</span>
                            )}
                          </td>
                          <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                            <button
                              onClick={() => {
                                const lat = coords[0]?.[1] || 27.985;
                                const lng = coords[0]?.[0] || 85.642;
                                window.open(`/gis-map?filter=hazard&lat=${lat}&lng=${lng}`, '_blank');
                              }}
                              className="dt-btn"
                              style={{ padding: '0.25rem 0.6rem', fontSize: '0.76rem', background: '#f0f9ff', color: '#0284c7', border: '1px solid #bae6fd', cursor: 'pointer', fontWeight: 700 }}
                            >
                              नक्सामा हेर्नुहोस्
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {(activeTab === 'broadcast' || activeTab === 'hydromet' || activeTab === 'cameras') && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
          <DisasterCommandTabs
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            stats={stats}
            history={history}
            sensors={sensors}
            isSensorsLoading={isSensorsLoading}
            refetchSensors={refetchSensors}
            cameras={cameras}
            isCamerasLoading={isCamerasLoading}
            refetchCameras={refetchCameras}
            cameraStats={cameraStats}
            activeSensorAlerts={activeSensorAlerts}
            emergencyTemplates={emergencyTemplates}
            handleApplyTemplate={handleApplyTemplate}
            handleApplySensorAlert={handleApplySensorAlert}
            handleSendBroadcast={handleSendBroadcast}
            alertTitle={alertTitle}
            setAlertTitle={setAlertTitle}
            alertMessage={alertMessage}
            setAlertMessage={setAlertMessage}
            hazardType={hazardType}
            setHazardType={setHazardType}
            targetWard={targetWard}
            setTargetWard={setTargetWard}
            useSms={useSms}
            setUseSms={setUseSms}
            useWhatsapp={useWhatsapp}
            setUseWhatsapp={setUseWhatsapp}
            isSuccessNotification={isSuccessNotification}
            broadcastMutation={broadcastMutation}
            sensorTelemetryMutation={sensorTelemetryMutation}
            cameraFilter={cameraFilter}
            setCameraFilter={setCameraFilter}
            setSelectedCamera={setSelectedCamera}
            cameraPingMutation={cameraPingMutation}
          />
        </Suspense>
      )}
      {/* Tab 3: Safe Evacuation Shelters & Relief Stock */}
      {activeTab === 'shelters' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Shelters Control Header */}
          <div
            className="dt-card"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: '1.15rem',
                  fontWeight: 700,
                  color: '#166534',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  margin: 0,
                }}
              >
                <Tent size={22} color="#15803d" />
                <span>सुरक्षित आपतकालीन आश्रयस्थलहरू (Evacuation Shelters)</span>
              </h2>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: '#15803d' }}>
                बाढी, पहिरो तथा आपतकालीन अवस्थामा नागरिकहरूलाई सुरक्षित राख्न तोकिएका आश्रयस्थलहरू
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '0.825rem',
                  fontWeight: 700,
                  backgroundColor: '#dcfce7',
                  color: '#166534',
                  padding: '0.4rem 0.8rem',
                  borderRadius: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  border: '1px solid #86efac',
                }}
              >
                <Users size={15} />
                <span>कुल क्षमता: {totalShelterCapacity.toLocaleString()} जना ({shelters.length} आश्रयस्थल)</span>
              </span>

              <select
                className="dt-select"
                value={shelterWardFilter}
                onChange={(e) => setShelterWardFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                style={{ fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}
              >
                <option value="all">सबै वडाहरू ({shelters.length})</option>
                {getTenantWardNumbers().map((w) => {
                  const count = shelters.filter((s) => s.wardNumber === w).length;
                  return (
                    <option key={w} value={w}>
                      वडा नं. {w} ({count})
                    </option>
                  );
                })}
              </select>

              <button
                onClick={() => {
                  setSelectedShelter(null);
                  setIsShelterModalOpen(true);
                }}
                className="dt-btn"
                style={{
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                }}
              >
                <Plus size={16} /> नयाँ आश्रयस्थल दर्ता
              </button>
            </div>
          </div>

          {/* Shelters Cards Grid */}
          {isSheltersLoading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              आश्रयस्थलहरूको सूची लोड हुँदैछ...
            </div>
          ) : filteredShelters.length === 0 ? (
            <div className="dt-card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              यस वडामा कुनै आश्रयस्थल दर्ता गरिएको छैन।
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
              {filteredShelters.map((sh) => {
                const statusBadge =
                  sh.status === 'full' ? (
                    <span className="dt-badge dt-badge-danger">भरिएको (Full)</span>
                  ) : sh.status === 'standby' ? (
                    <span className="dt-badge dt-badge-warning">तयारी अवस्था</span>
                  ) : (
                    <span className="dt-badge dt-badge-success">सक्रिय (Active)</span>
                  );

                return (
                  <div
                    key={sh.id}
                    className="dt-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                          <span className="dt-badge dt-badge-info">वडा नं. {sh.wardNumber}</span>
                          {statusBadge}
                        </div>
                        <span style={{ fontSize: '0.8rem', color: '#166534', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Users size={14} /> क्षमता: {sh.capacity} जना
                        </span>
                      </div>

                      <h3
                        style={{
                          fontSize: '1.05rem',
                          fontWeight: 700,
                          color: 'var(--text-main)',
                          marginBottom: '0.4rem',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.4rem',
                        }}
                      >
                        <Tent size={18} color="#16a34a" style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>{sh.name}</span>
                      </h3>

                      <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.5rem' }}>
                        <MapPin size={14} color="#64748b" />
                        <span>
                          स्थान: <strong>{sh.location}</strong>
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem', fontSize: '0.775rem', color: '#475569' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Droplets size={14} color={sh.hasWater ? '#0284c7' : '#94a3b8'} />
                          खानेपानी: {sh.hasWater ? 'उपलब्ध' : 'ट्याङ्कर'}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Zap size={14} color={sh.hasPowerBackup ? '#eab308' : '#94a3b8'} />
                          बत्ती: {sh.hasPowerBackup ? 'सोलार/जेनेरेटर' : 'सामान्य'}
                        </span>
                      </div>

                      {sh.facilitiesDescription && (
                        <div
                          style={{
                            marginTop: '0.6rem',
                            fontSize: '0.775rem',
                            color: '#64748b',
                            backgroundColor: '#f8fafc',
                            padding: '0.4rem 0.6rem',
                            borderRadius: '6px',
                            border: '1px solid #f1f5f9',
                          }}
                        >
                          {sh.facilitiesDescription}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderTop: '1px solid var(--border)',
                        paddingTop: '0.75rem',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                      }}
                    >
                      <div>
                        {sh.contactPhone ? (
                          <a
                            href={`tel:${sh.contactPhone}`}
                            style={{
                              color: '#16a34a',
                              fontWeight: 700,
                              fontSize: '0.825rem',
                              textDecoration: 'none',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                            }}
                          >
                            <PhoneCall size={14} />
                            <span>
                              {sh.contactPerson ? `${sh.contactPerson}: ` : ''}
                              {sh.contactPhone}
                            </span>
                          </a>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>सम्पर्क नम्बर उपलब्ध छैन</span>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                        {sh.lat && sh.lng && (
                          <a
                            href={`/gis-map?filter=shelter&lat=${sh.lat}&lng=${sh.lng}`}
                            className="dt-btn dt-btn-xs"
                            style={{
                              backgroundColor: '#ecfdf5',
                              color: '#047857',
                              border: '1px solid #a7f3d0',
                              fontSize: '0.725rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.2rem',
                              textDecoration: 'none',
                            }}
                            title="GIS नक्सामा हेर्नुहोस्"
                          >
                            <ExternalLink size={12} /> नक्सा
                          </a>
                        )}
                        <button
                          onClick={() => {
                            setSelectedShelter(sh);
                            setIsShelterModalOpen(true);
                          }}
                          className="dt-btn dt-btn-xs"
                          style={{ backgroundColor: '#f1f5f9', color: '#475569', fontSize: '0.725rem' }}
                          title="सम्पादन गर्नुहोस्"
                        >
                          <Edit size={12} />
                        </button>
                        <button
                          onClick={() => confirmRemove(`के तपाईं "${sh.name}" आश्रयस्थल हटाउन निश्चित हुनुहुन्छ?`, () => deleteShelterMutation.mutate(sh.id!))}
                          className="dt-btn dt-btn-xs"
                          style={{ backgroundColor: '#fee2e2', color: '#dc2626', border: '1px solid #fca5a5', fontSize: '0.725rem' }}
                          title="हटाउनुहोस्"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 9: Disaster Recovery & Reconstruction Projects */}
      {activeTab === 'recovery_projects' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
          <RecoveryProjectsTab />
        </Suspense>
      )}

      {(Boolean(selectedCamera) || isEventModalOpen || isContactModalOpen || isShelterModalOpen || isReliefModalOpen || isFundModalOpen || isSettlementModalOpen) && (
        <Suspense fallback={null}>
          <DisasterPageModals
            selectedCamera={selectedCamera}
            setSelectedCamera={setSelectedCamera}
            cameraPingMutation={cameraPingMutation}
            isEventModalOpen={isEventModalOpen}
            setIsEventModalOpen={setIsEventModalOpen}
            selectedEvent={selectedEvent}
            setSelectedEvent={setSelectedEvent}
            createEventMutation={createEventMutation}
            updateEventMutation={updateEventMutation}
            isContactModalOpen={isContactModalOpen}
            setIsContactModalOpen={setIsContactModalOpen}
            createContactMutation={createContactMutation}
            isShelterModalOpen={isShelterModalOpen}
            setIsShelterModalOpen={setIsShelterModalOpen}
            selectedShelter={selectedShelter}
            setSelectedShelter={setSelectedShelter}
            createShelterMutation={createShelterMutation}
            updateShelterMutation={updateShelterMutation}
            isReliefModalOpen={isReliefModalOpen}
            setIsReliefModalOpen={setIsReliefModalOpen}
            createReliefItemMutation={createReliefItemMutation}
            isFundModalOpen={isFundModalOpen}
            setIsFundModalOpen={setIsFundModalOpen}
            createReliefFundMutation={createReliefFundMutation}
            isSettlementModalOpen={isSettlementModalOpen}
            setIsSettlementModalOpen={setIsSettlementModalOpen}
            createSettlementMutation={createSettlementMutation}
          />
        </Suspense>
      )}
      {confirmModal}
    </div>
  );
};

export default DisasterPage;

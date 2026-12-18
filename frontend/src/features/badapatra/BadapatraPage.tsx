import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { badapatraApi } from '../../api/badapatra';
import type { CitizenCharterService } from '../../types/badapatra';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { useOfficialBranches } from '../../hooks/useOfficialBranches';
import { useTenant } from '../../context/TenantContext';
import { ANTHEM_LYRICS_LINES, useNationalAnthem0910 } from '../../hooks/useNationalAnthem0910';
import {
  FileText,
  Search,
  Clock,
  Coins,
  UserCheck,
  Building,
  CheckSquare,
  HelpCircle,
  MapPin,
  ChevronDown,
  ChevronUp,
  PhoneCall,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  CheckCircle2,
  Filter,
  Printer,
  Volume2,
  VolumeX,
  Play,
  Square,
  Music,
  BellRing,
  Monitor,
  Loader2,
  Download,
  FileSpreadsheet,
  Landmark,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNepaliDigits = (value: string | number): string =>
  String(value).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

interface ServiceFormData {
  id?: string;
  name: string;
  isWardLevel: boolean;
  category: string;
  department: string;
  wardNo: number | 'all';
  fee: string;
  timeRequired: string;
  responsibleOfficial: string;
  grievanceOfficial: string;
  roomNo: string;
  requiredDocuments: string;
  procedure: string;
}

const DEFAULT_FORM: ServiceFormData = {
  name: '',
  isWardLevel: true,
  category: 'वडा कार्यालय',
  department: 'वडा कार्यालय',
  wardNo: 'all',
  fee: 'निःशुल्क',
  timeRequired: 'सोही दिन',
  responsibleOfficial: 'वडा सचिव / वडा अध्यक्ष',
  grievanceOfficial: 'प्रमुख प्रशासकीय अधिकृत',
  roomNo: 'वडा प्रशासन कक्ष',
  requiredDocuments: '१) व्यहोरा खुल्ने निवेदन\n२) नागरिकता प्रमाणपत्रको प्रतिलिपि',
  procedure: 'फारम भरी आवश्यक कागजात संलग्न गरी कार्यालयमा पेश गर्ने।',
};

export interface BadapatraPageProps {
  readOnly?: boolean;
}

export const BadapatraPage: React.FC<BadapatraPageProps> = ({ readOnly = false }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();
  const { settings } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const totalWards = Math.max(1, Number(settings?.total_wards || 8));
  const palikaPhone = settings?.phone || '';
  const palikaWebsite = settings?.website || (typeof window !== 'undefined' ? window.location.origin : '');
  const emblemUrl = settings?.emblem_url || '/emblem-of-nepal.png';

  const wardOptions = useMemo(() => {
    const opts = [{ id: 'all', name: `सबै वडा (१-${toNepaliDigits(totalWards)})` }];
    for (let w = 1; w <= totalWards; w++) {
      opts.push({ id: String(w), name: `वडा नं. ${toNepaliDigits(w)}` });
    }
    return opts;
  }, [totalWards]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedScope, setSelectedScope] = useState<'all' | 'ward' | 'palika' | 'free'>('all');
  const [selectedWard, setSelectedWard] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedServiceId, setExpandedServiceId] = useState<string | null>('145');

  // Modal State for Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [formData, setFormData] = useState<ServiceFormData>(DEFAULT_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Audio, TTS & Shared 09:05 AM National Anthem Hook
  const [playingServiceId, setPlayingServiceId] = useState<string | null>(null);
  const [ttsVoice, setTtsVoice] = useState<'female' | 'male'>('female');
  const { withCurrentOption } = useOfficialBranches();
  const [isVoiceLoading, setIsVoiceLoading] = useState<string | null>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopServiceTts = () => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingServiceId(null);
    setIsVoiceLoading(null);
  };

  const {
    audioEnabled,
    audioUnlocked,
    isAnthemPlaying,
    anthemAutoplayBlocked,
    anthemProgress,
    nowClock,
    nextAnthemLabel,
    toggleAnthemSchedule,
    playNationalAnthem,
    stopNationalAnthem,
  } = useNationalAnthem0910(stopServiceTts);

  useEffect(() => {
    return () => {
      stopServiceTts();
    };
  }, []);

  const speakText = async (text: string, serviceId: string) => {
    // If clicking the currently playing service, stop it
    if (playingServiceId === serviceId || isVoiceLoading === serviceId) {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setPlayingServiceId(null);
      setIsVoiceLoading(null);
      return;
    }

    // Stop any other currently playing audio
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    try {
      setIsVoiceLoading(serviceId);
      const audioBlob = await badapatraApi.generateSpeech(text, ttsVoice);
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      currentAudioRef.current = audio;

      audio.onended = () => {
        setPlayingServiceId(null);
        URL.revokeObjectURL(audioUrl);
      };
      audio.onerror = () => {
        setPlayingServiceId(null);
        URL.revokeObjectURL(audioUrl);
      };

      setIsVoiceLoading(null);
      setPlayingServiceId(serviceId);
      await audio.play();
    } catch {
      // Graceful browser SpeechSynthesis fallback when cloud TTS key is unavailable
      setIsVoiceLoading(null);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'ne-NP';
        utter.rate = 0.95;
        utter.onend = () => setPlayingServiceId(null);
        utter.onerror = () => setPlayingServiceId(null);
        setPlayingServiceId(serviceId);
        window.speechSynthesis.speak(utter);
      } else {
        setPlayingServiceId(null);
      }
    }
  };

  const { data: rawServices = [], isLoading } = useQuery({
    queryKey: ['badapatra-services'],
    queryFn: () => badapatraApi.getAllServices(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: summary } = useQuery({
    queryKey: ['badapatra-summary'],
    queryFn: () => badapatraApi.getSummary(),
    staleTime: 1000 * 60 * 5,
  });

  // Ensure services is always an array
  const services: CitizenCharterService[] = useMemo(() => {
    if (Array.isArray(rawServices)) return rawServices;
    if (rawServices && typeof rawServices === 'object' && Array.isArray((rawServices as any).data)) {
      return (rawServices as any).data;
    }
    return [];
  }, [rawServices]);

  // Scope Counts
  const totalCount = services.length;
  const wardCount = useMemo(() => services.filter((s) => s.isWardLevel).length, [services]);
  const palikaCount = useMemo(() => services.filter((s) => !s.isWardLevel).length, [services]);
  const freeCount = useMemo(
    () =>
      services.filter((s) => {
        const feeText = (s.fee || '').toLowerCase();
        return feeText.includes('निःशुल्क') || feeText.includes('निशुल्क') || feeText.includes('नलाग्ने');
      }).length,
    [services]
  );
  const sameDayCount = useMemo(
    () => services.filter((s) => (s.timeRequired || '').includes('सोही दिन')).length,
    [services]
  );

  // Extract unique categories
  const categories = useMemo(() => {
    const cats = new Set<string>();
    services.forEach((s) => {
      if (s.category) cats.add(s.category);
    });
    return Array.from(cats);
  }, [services]);

  // Filtered Services
  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const sName = service.name || '';
      const sOfficial = service.responsibleOfficial || '';
      const sDept = service.department || '';
      const sDocs = Array.isArray(service.requiredDocuments) ? service.requiredDocuments : [];

      const matchesSearch =
        !searchTerm ||
        sName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sOfficial.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sDept.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sDocs.some((doc) => doc.toLowerCase().includes(searchTerm.toLowerCase()));

      const feeText = (service.fee || '').toLowerCase();
      const isFree = feeText.includes('निःशुल्क') || feeText.includes('निशुल्क') || feeText.includes('नलाग्ने');

      const matchesScope =
        selectedScope === 'all'
          ? true
          : selectedScope === 'ward'
          ? !!service.isWardLevel
          : selectedScope === 'palika'
          ? !service.isWardLevel
          : isFree;

      const matchesWard =
        selectedWard === 'all' ||
        !service.isWardLevel ||
        service.wardNo === 'all' ||
        !service.wardNo ||
        String(service.wardNo) === String(selectedWard);

      const matchesCategory =
        selectedCategory === 'all' || service.category === selectedCategory;

      return matchesSearch && matchesScope && matchesWard && matchesCategory;
    });
  }, [services, searchTerm, selectedScope, selectedWard, selectedCategory]);

  const badapatraPagination = usePagination(
    filteredServices,
    20,
    `${searchTerm}-${selectedScope}-${selectedWard}-${selectedCategory}`
  );

  const showNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleOpenCreate = () => {
    setModalMode('create');
    setFormData({
      ...DEFAULT_FORM,
      isWardLevel: selectedScope === 'palika' ? false : true,
      category: selectedScope === 'palika' ? 'प्रशासन तथा योजना शाखा' : 'वडा कार्यालय',
      department: selectedScope === 'palika' ? 'गाउँपालिका केन्द्र' : 'वडा कार्यालय',
      wardNo: selectedWard !== 'all' ? Number(selectedWard) : 'all',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (service: CitizenCharterService, e: React.MouseEvent) => {
    e.stopPropagation();
    setModalMode('edit');
    const docs = Array.isArray(service.requiredDocuments)
      ? service.requiredDocuments.join('\n')
      : String(service.requiredDocuments || '');

    setFormData({
      id: service.id,
      name: service.name,
      isWardLevel: !!service.isWardLevel,
      category: service.category || (service.isWardLevel ? 'वडा कार्यालय' : 'गाउँकार्यपालिका'),
      department: service.department || (service.isWardLevel ? 'वडा कार्यालय' : 'गाउँपालिका केन्द्र'),
      wardNo: service.wardNo !== undefined ? service.wardNo : 'all',
      fee: service.fee || 'निःशुल्क',
      timeRequired: service.timeRequired || 'सोही दिन',
      responsibleOfficial: service.responsibleOfficial || 'सम्बन्धित अधिकारी',
      grievanceOfficial: service.grievanceOfficial || 'प्रमुख प्रशासकीय अधिकृत',
      roomNo: service.roomNo || 'प्रशासन कक्ष',
      requiredDocuments: docs,
      procedure: service.procedure || '',
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (service: CitizenCharterService, e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmed = await confirm({
      title: 'सेवा हटाउने पुष्टि',
      message: `के तपाईं "${service.name}" सेवा नागरिक बडापत्रबाट हटाउन निश्चित हुनुहुन्छ?`,
      tone: 'danger',
      confirmText: 'हटाउनुहोस्',
    });
    if (!confirmed) return;

    try {
      await badapatraApi.deleteService(service.id);
      await queryClient.invalidateQueries({ queryKey: ['badapatra-services'] });
      await queryClient.invalidateQueries({ queryKey: ['badapatra-summary'] });
      showNotice(`"${service.name}" सेवा सफलतापूर्वक हटाइयो।`);
    } catch (err: any) {
      toast.error(`सेवा हटाउन सकिएन: ${err.message || 'त्रुटि देखा पर्यो'}`);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('कृपया सेवाको नाम प्रविष्ट गर्नुहोस्।');
      return;
    }

    setIsSaving(true);
    try {
      const docArray = formData.requiredDocuments
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload: Partial<CitizenCharterService> = {
        name: formData.name.trim(),
        isWardLevel: formData.isWardLevel,
        category: formData.category.trim() || (formData.isWardLevel ? 'वडा कार्यालय' : 'गाउँकार्यपालिका'),
        department: formData.department.trim() || (formData.isWardLevel ? 'वडा कार्यालय' : 'गाउँपालिका केन्द्र'),
        wardNo: formData.isWardLevel ? formData.wardNo : undefined,
        fee: formData.fee.trim() || 'निःशुल्क',
        timeRequired: formData.timeRequired.trim() || 'सोही दिन',
        responsibleOfficial: formData.responsibleOfficial.trim() || (formData.isWardLevel ? 'वडा सचिव / वडा अध्यक्ष' : 'शाखा प्रमुख'),
        grievanceOfficial: formData.grievanceOfficial.trim() || 'प्रमुख प्रशासकीय अधिकृत',
        roomNo: formData.roomNo.trim() || (formData.isWardLevel ? 'वडा प्रशासन कक्ष' : 'प्रशासन कक्ष'),
        requiredDocuments: docArray.length > 0 ? docArray : ['आवश्यक कागजातको विवरण कार्यालयबाट उपलब्ध हुनेछ।'],
        procedure: formData.procedure.trim() || 'फारम भरी आवश्यक कागजात संलग्न गरी कार्यालयमा पेश गर्ने।',
      };

      if (modalMode === 'create') {
        await badapatraApi.createService(payload);
        showNotice(`नयाँ सेवा "${payload.name}" सफलतापूर्वक बडापत्रमा थप गरियो।`);
      } else if (modalMode === 'edit' && formData.id) {
        await badapatraApi.updateService(formData.id, payload);
        showNotice(`सेवा "${payload.name}" सफलतापूर्वक अद्यावधिक गरियो।`);
      }

      await queryClient.invalidateQueries({ queryKey: ['badapatra-services'] });
      await queryClient.invalidateQueries({ queryKey: ['badapatra-summary'] });
      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(`बडापत्र सुरक्षित गर्न सकिएन: ${err.message || 'त्रुटि देखा पर्यो'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const [isExporting, setIsExporting] = useState(false);

  const handleExportToExcel = async () => {
    try {
      setIsExporting(true);
      const servicesToExport = services;

      if (!servicesToExport || servicesToExport.length === 0) {
        toast.error('Export गर्न कुनै पनि सेवा विवरण भेटिएन।');
        setIsExporting(false);
        return;
      }

      const XLSX = await import('xlsx');
      const wb = XLSX.utils.book_new();

      // 1. Sheet 1: Citizen_Charter_Standard (matching D:\Project\CITIZEN_CHARTER_2026-09-24 10_55_37.784267+00_00.xlsx)
      const cols42 = [
        'id', 'created_at', 'last_modified', 'deleted_at',
        'service_details', 'service_details_ne', 'service_details_en', 'service_details_ol',
        'required_process', 'required_documents', 'required_documents_ne', 'required_documents_en', 'required_documents_ol',
        'fees', 'fees_ne', 'fees_en', 'fees_ol',
        'processing_time', 'processing_time_ne', 'processing_time_en', 'processing_time_ol',
        'responsible_person_or_section', 'responsible_person_or_section_ne', 'responsible_person_or_section_en', 'responsible_person_or_section_ol',
        'flow_time', 'flow_time_ne', 'flow_time_en', 'flow_time_ol',
        'complaint_officer', 'service_code', 'service_type', 'online_service_link',
        'providing_department', 'fee_details', 'process_steps', 'related_law',
        'feature_icon', 'is_active', 'department', 'ward', 'ward_department'
      ];

      const nowIso = new Date().toISOString().replace('T', ' ').substring(0, 19) + '+00:00';

      const rows42 = servicesToExport.map((s) => {
        const docsStr = Array.isArray(s.requiredDocuments)
          ? s.requiredDocuments.join('\n')
          : String(s.requiredDocuments || '');
        const isWard = s.isWardLevel ?? true;
        const dept = s.department || (isWard ? 'वडा कार्यालय' : 'गाउँपालिका केन्द्र');
        const room = s.roomNo || (isWard ? 'वडा प्रशासन कक्ष' : 'प्रशासन कक्ष');
        const proc = s.procedure || 'फारम भरी आवश्यक कागजात संलग्न गरी कार्यालयमा पेश गर्ने।';
        const fee = s.fee || 'निःशुल्क';
        const timeReq = s.timeRequired || 'सोही दिन';
        const official = s.responsibleOfficial || 'वडा सचिव / शाखा प्रमुख';
        const complaint = s.grievanceOfficial || 'प्रमुख प्रशासकीय अधिकृत / गाउँपालिका उपाध्यक्ष';

        return [
          s.id,
          nowIso,
          nowIso,
          '',
          s.name,
          s.name,
          '',
          '',
          proc,
          docsStr,
          docsStr,
          '',
          '',
          fee,
          fee,
          '',
          '',
          timeReq,
          timeReq,
          '',
          '',
          official,
          official,
          '',
          '',
          '',
          '',
          '',
          '',
          complaint,
          `S-${s.id}`,
          isWard ? 'वडा तह' : `${palikaName} तह`,
          palikaWebsite,
          dept,
          fee,
          proc,
          'स्थानीय सरकार सञ्चालन ऐन, २०७४',
          'file-text',
          'TRUE',
          s.category || dept,
          isWard ? `सबै वडा (१-${toNepaliDigits(totalWards)})` : `${palikaName} केन्द्र`,
          room
        ];
      });

      const ws1 = XLSX.utils.aoa_to_sheet([cols42, ...rows42]);
      XLSX.utils.book_append_sheet(wb, ws1, 'Citizen_Charter_Standard');

      // 2. Sheet 2: नागरिक_वडापत्र_विस्तृत
      const nepaliCols = [
        'क्र.सं.',
        'सेवाको नाम (Service Name)',
        'तह (Level)',
        'शाखा / वडा (Department / Ward)',
        'दस्तुर (Fee)',
        'लाग्ने समय (Processing Time)',
        'जिम्मेवार अधिकारी (Responsible Official)',
        'सेवा प्रवाह कक्ष (Room No)',
        'आवश्यक कागजातहरू (Required Documents)',
        'सेवा प्रक्रिया (Procedure)',
        'गुनासो सुन्ने अधिकारी (Grievance Officer)'
      ];

      const rowsNepali = servicesToExport.map((s, idx) => {
        const docsStr = Array.isArray(s.requiredDocuments)
          ? s.requiredDocuments.join('\n')
          : String(s.requiredDocuments || '');
        const isWard = s.isWardLevel ?? true;

        return [
          idx + 1,
          s.name,
          isWard ? 'वडा तह' : 'पालिका केन्द्र',
          s.department || (isWard ? 'वडा कार्यालय' : 'गाउँपालिका केन्द्र'),
          s.fee || 'निःशुल्क',
          s.timeRequired || 'सोही दिन',
          s.responsibleOfficial || 'वडा सचिव / शाखा प्रमुख',
          s.roomNo || (isWard ? 'वडा प्रशासन कक्ष' : 'प्रशासन कक्ष'),
          docsStr,
          s.procedure || 'फारम भरी आवश्यक कागजात संलग्न गरी कार्यालयमा पेश गर्ने।',
          s.grievanceOfficial || 'प्रमुख प्रशासकीय अधिकृत / गाउँपालिका उपाध्यक्ष'
        ];
      });

      const ws2 = XLSX.utils.aoa_to_sheet([nepaliCols, ...rowsNepali]);
      ws2['!cols'] = [
        { wch: 8 },
        { wch: 38 },
        { wch: 14 },
        { wch: 22 },
        { wch: 16 },
        { wch: 20 },
        { wch: 25 },
        { wch: 18 },
        { wch: 45 },
        { wch: 35 },
        { wch: 30 },
      ];

      XLSX.utils.book_append_sheet(wb, ws2, 'नागरिक_वडापत्र_विस्तृत');

      const d = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const timestamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}_${pad(d.getMinutes())}_${pad(d.getSeconds())}`;
      const filename = `CITIZEN_CHARTER_${timestamp}.xlsx`;

      XLSX.writeFile(wb, filename);
      setActionNotice(`सफलतापूर्वक ${servicesToExport.length} वटा नागरिक वडापत्र सेवाहरू "${filename}" मा Export भयो!`);
    } catch (err: any) {
      toast.error(`Export असफल भयो: ${err.message || 'त्रुटि'}`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      style={{
        width: '100%',
        fontFamily: "'Noto Sans Devanagari', 'Mukta', 'Kalimati', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        color: '#0F172A',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
          padding: readOnly ? '0 0 1.25rem' : '0.25rem 0 2.5rem',
        }}
      >
      <style>{`
        .badapatra-tabs-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
          padding: 14px 16px;
          background: #F8FAFC;
          border-bottom: 1px solid #E2E8F0;
        }
        @media (min-width: 1100px) {
          .badapatra-tabs-grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }
        }
        @media (max-width: 600px) {
          .badapatra-tabs-grid {
            grid-template-columns: 1fr;
          }
        }
        .badapatra-tab-btn {
          padding: 11px 14px;
          border: 1px solid #E2E8F0;
          border-left: 4px solid #CBD5E1;
          border-radius: 10px;
          background: #FFFFFF;
          color: #0F172A;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          text-align: left;
          transition: all 0.18s ease;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
          font-family: inherit;
        }
        .badapatra-tab-btn:hover {
          background: #EFF6FF;
          border-color: #BFDBFE;
          border-left-color: #2460B9;
        }
        .badapatra-tab-btn.active {
          background: linear-gradient(135deg, #2460B9 0%, #19478C 100%);
          border-color: #19478C;
          border-left: 4px solid #DC143C;
          color: #FFFFFF;
          box-shadow: 0 4px 12px rgba(36, 96, 185, 0.25);
        }
        .badapatra-service-title {
          color: #0F172A !important;
          font-family: 'Noto Sans Devanagari', 'Mukta', 'Kalimati', sans-serif !important;
          font-size: 1.06rem;
          font-weight: 800;
          line-height: 1.45;
          margin: 0;
        }
        .badapatra-kpi-card {
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }
        .badapatra-kpi-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08) !important;
        }
        .badapatra-service-card {
          transition: transform 0.16s ease, box-shadow 0.18s ease, border-color 0.18s ease;
        }
        .badapatra-service-card:hover {
          border-color: #93C5FD !important;
          box-shadow: 0 8px 22px rgba(36, 96, 185, 0.09) !important;
        }
        @keyframes anthemPulse {
          0%, 100% { transform: scaleY(0.45); }
          50% { transform: scaleY(1); }
        }
        .anthem-bar {
          display: inline-block;
          width: 4px;
          height: 18px;
          border-radius: 3px;
          background: #FDE047;
          transform-origin: bottom;
          animation: anthemPulse 0.85s ease-in-out infinite;
        }
      `}</style>

      {/* Action Notice Alert (Admin Only) */}
      {!readOnly && actionNotice && (
        <div
          style={{
            backgroundColor: '#ecfdf5',
            color: '#065f46',
            border: '1px solid #a7f3d0',
            borderRadius: '12px',
            padding: '1rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            fontWeight: 600,
            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.1)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle2 size={20} color="#059669" />
            <span>{actionNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#065f46' }}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Modern Nepal Gov Executive Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #091E42 0%, #163E7A 52%, #1D4ED8 100%)',
          borderRadius: '18px',
          borderBottom: '4px solid #DC143C',
          padding: '22px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          color: '#FFFFFF',
          boxShadow: '0 12px 30px rgba(15, 38, 89, 0.22)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: '1 1 440px', position: 'relative', zIndex: 1 }}>
          <div
            style={{
              width: '58px',
              height: '58px',
              borderRadius: '14px',
              background: 'rgba(255, 255, 255, 0.14)',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              backdropFilter: 'blur(6px)',
              boxShadow: '0 6px 16px rgba(0, 0, 0, 0.18)',
            }}
          >
            <img
              src={emblemUrl}
              alt="नेपाल सरकार निशाना छाप"
              style={{ width: '40px', height: '40px', objectFit: 'contain' }}
              onError={(e: any) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  backgroundColor: 'rgba(220, 20, 60, 0.9)',
                  color: '#FFFFFF',
                  padding: '2px 10px',
                  borderRadius: '999px',
                  letterSpacing: '0.25px',
                }}
              >
                नेपाल सरकार • स्थानीय तह सेवा प्रवाह निर्देशिका
              </span>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  color: '#E0F2FE',
                  padding: '2px 10px',
                  borderRadius: '999px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <Clock size={12} />
                {toNepaliDigits(
                  `${String(nowClock.getHours()).padStart(2, '0')}:${String(nowClock.getMinutes()).padStart(2, '0')}:${String(nowClock.getSeconds()).padStart(2, '0')}`
                )}
              </span>
            </div>
            <h1 style={{ fontSize: '23px', fontWeight: 900, color: '#FFFFFF', margin: '2px 0 4px', lineHeight: 1.3 }}>
              डिजिटल नागरिक वडापत्र (Citizen Charter)
            </h1>
            <p style={{ margin: 0, fontSize: '13px', color: '#DBEAFE', fontWeight: 500, lineHeight: 1.5 }}>
              {palikaName} केन्द्र तथा १ देखि {toNepaliDigits(totalWards)} वटै वडा कार्यालयहरूबाट प्रवाह गरिने सेवा, दस्तुर, समय र आवश्यक कागजातको आधिकारिक विवरण
            </p>
          </div>
        </div>

        <div className="no-print" style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', position: 'relative', zIndex: 1 }}>
          <button
            type="button"
            onClick={() => navigate('/badapatra-tv')}
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.45)',
              color: '#FDE047',
              border: '1px solid rgba(253, 224, 71, 0.55)',
              borderRadius: '9px',
              padding: '9px 13px',
              fontWeight: 800,
              fontSize: '12.5px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
            title="वडापत्रलाई मात्र Fullscreen Presentation / LED TV मोडमा खोल्नुहोस्"
          >
            <Monitor size={15} />
            <span>प्रस्तुति मोड (TV)</span>
          </button>

          <button
            type="button"
            onClick={() => playNationalAnthem(false)}
            style={{
              background: isAnthemPlaying
                ? 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)'
                : 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.35)',
              borderRadius: '9px',
              padding: '9px 14px',
              fontWeight: 800,
              fontSize: '13px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
            }}
            title="नेपाली राष्ट्रिय गान (सयौं थुँगा फूलका हामी...) बजाउनुहोस् / रोक्नुहोस्"
          >
            {isAnthemPlaying ? <Square size={14} fill="#FFFFFF" /> : <Music size={15} />}
            <span>{isAnthemPlaying ? 'राष्ट्रिय गान रोक्नुहोस्' : 'राष्ट्रिय गान बजाउनुहोस्'}</span>
          </button>

          <button
            type="button"
            onClick={toggleAnthemSchedule}
            style={{
              backgroundColor: audioEnabled ? 'rgba(16, 185, 129, 0.22)' : 'rgba(255, 255, 255, 0.14)',
              color: '#FFFFFF',
              border: audioEnabled ? '1px solid rgba(110, 231, 183, 0.65)' : '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '9px',
              padding: '9px 13px',
              fontWeight: 700,
              fontSize: '12.5px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
            title="दैनिक बिहान ०९:०५ बजे स्वतः राष्ट्रिय गान बजाउने तालिका अन/अफ गर्नुहोस्"
          >
            {audioEnabled ? <Volume2 size={15} color="#A7F3D0" /> : <VolumeX size={15} color="#CBD5E1" />}
            <span>{audioEnabled ? '०९:०५ अटो-प्ले: सक्रिय' : '०९:०५ अटो-प्ले: बन्द'}</span>
          </button>

          {!readOnly && (
            <button
              type="button"
              onClick={handleExportToExcel}
              disabled={isExporting}
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.14)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '9px',
                padding: '9px 13px',
                fontWeight: 700,
                fontSize: '13px',
                cursor: isExporting ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                opacity: isExporting ? 0.7 : 1,
              }}
              title="डिजिटल नागरिक वडापत्रलाई Excel (.xlsx) मा Export गर्नुहोस्"
            >
              <Download size={15} />
              <span>{isExporting ? 'Export हुँदैछ...' : 'एक्सेल'}</span>
            </button>
          )}

          {!readOnly ? (
            <button
              type="button"
              onClick={handleOpenCreate}
              style={{
                backgroundColor: '#FFFFFF',
                color: '#0F2942',
                border: 'none',
                borderRadius: '9px',
                padding: '9px 15px',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.16)',
              }}
            >
              <Plus size={16} />
              <span>नयाँ सेवा थप्नुहोस्</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                backgroundColor: '#FFFFFF',
                color: '#0F2942',
                border: 'none',
                borderRadius: '9px',
                padding: '9px 15px',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.16)',
              }}
              title="वडापत्र प्रिन्ट वा PDF सेभ गर्नुहोस्"
            >
              <Printer size={15} />
              <span>प्रिन्ट / PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* 09:05 AM Daily National Anthem Schedule Strip & Now-Playing Banner */}
      {(isAnthemPlaying || anthemAutoplayBlocked) ? (
        <div
          className="no-print"
          style={{
            background: 'linear-gradient(135deg, #7F1D1D 0%, #B91C1C 45%, #1E3A8A 100%)',
            color: '#FFFFFF',
            borderRadius: '14px',
            padding: '16px 20px',
            boxShadow: '0 10px 25px rgba(185, 28, 28, 0.25)',
            border: '1px solid rgba(254, 202, 202, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '22px', padding: '4px 8px', background: 'rgba(255,255,255,0.14)', borderRadius: '8px' }}>
                <span className="anthem-bar" style={{ animationDelay: '0s' }} />
                <span className="anthem-bar" style={{ animationDelay: '0.2s' }} />
                <span className="anthem-bar" style={{ animationDelay: '0.4s' }} />
                <span className="anthem-bar" style={{ animationDelay: '0.1s' }} />
              </div>
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#FDE047', letterSpacing: '0.3px' }}>
                  {anthemAutoplayBlocked
                    ? '⏰ बिहान ०९:०५ बज्यो — ब्राउजर अडियो नीतिका कारण एकपटक क्लिक गरी बजाउनुहोस्'
                    : '🇳🇵 नेपाली राष्ट्रिय गान बज्दैछ (०९:०५ बजे दैनिक प्रसारण)'}
                </div>
                <div style={{ fontSize: '16px', fontWeight: 900, marginTop: '1px' }}>
                  “सयौं थुँगा फूलका हामी, एउटै माला नेपाली...”
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => (isAnthemPlaying ? stopNationalAnthem() : playNationalAnthem(false))}
              style={{
                backgroundColor: '#FFFFFF',
                color: '#991B1B',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 14px',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {isAnthemPlaying ? <Square size={14} fill="#991B1B" /> : <Play size={14} fill="#991B1B" />}
              <span>{isAnthemPlaying ? 'बन्द गर्नुहोस्' : 'अहिले बजाउनुहोस्'}</span>
            </button>
          </div>

          {isAnthemPlaying && (
            <>
              <div style={{ width: '100%', height: '6px', borderRadius: '999px', backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${anthemProgress}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #FDE047, #FBBF24)',
                    transition: 'width 0.4s linear',
                  }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '4px 16px', fontSize: '12.5px', color: '#FEF3C7', fontWeight: 600 }}>
                {ANTHEM_LYRICS_LINES.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <div
          className="no-print"
          style={{
            background: 'linear-gradient(90deg, #EFF6FF 0%, #FFFFFF 55%, #FEF2F2 100%)',
            borderRadius: '12px',
            border: '1px solid #BFDBFE',
            padding: '10px 16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            fontSize: '12.5px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '8px',
                backgroundColor: '#DBEAFE',
                color: '#1D4ED8',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BellRing size={15} />
            </span>
            <strong style={{ color: '#0F172A' }}>बिहान ०९:०५ बजे राष्ट्रिय गान तालिका:</strong>
            <span style={{ color: '#1E40AF', fontWeight: 700 }}>{nextAnthemLabel}</span>
            {audioEnabled && !audioUnlocked && (
              <span
                style={{
                  fontSize: '11.5px',
                  backgroundColor: '#FEF3C7',
                  color: '#92400E',
                  border: '1px solid #FDE68A',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  fontWeight: 700,
                }}
              >
                अटो-प्लेका लागि स्क्रिनमा १ पटक क्लिक गर्नुहोस्
              </span>
            )}
            {audioEnabled && audioUnlocked && (
              <span
                style={{
                  fontSize: '11.5px',
                  backgroundColor: '#ECFDF5',
                  color: '#065F46',
                  border: '1px solid #A7F3D0',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  fontWeight: 700,
                }}
              >
                अडियो तयार छ ✓
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: '7px',
                padding: '3px 8px',
                fontSize: '12px',
                fontWeight: 700,
                color: '#1E293B',
              }}
              title="वडापत्र वाचन गर्ने नेपाली स्वर छान्नुहोस्"
            >
              <Volume2 size={13} color="#2460B9" />
              <span>वाचन स्वर:</span>
              <select
                value={ttsVoice}
                onChange={(e) => setTtsVoice(e.target.value as 'female' | 'male')}
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontWeight: 700,
                  fontSize: '12px',
                  color: '#19478C',
                  outline: 'none',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <option value="female">नेपाली समाचार वाचिका (महिला स्पष्ट)</option>
                <option value="male">नेपाली उद्घोषक (पुरुष स्पष्ट)</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => playNationalAnthem(false)}
              style={{
                backgroundColor: '#FFFFFF',
                color: '#B91C1C',
                border: '1px solid #FECACA',
                borderRadius: '7px',
                padding: '5px 11px',
                fontWeight: 700,
                fontSize: '12px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Play size={12} fill="#B91C1C" />
              <span>परीक्षण / अहिले सुन्नुहोस्</span>
            </button>
          </div>
        </div>
      )}

      {/* 4 Official Nepal Gov KPI Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
        <div
          className="badapatra-kpi-card"
          style={{
            background: 'linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 100%)',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #BFDBFE',
            borderLeft: '5px solid #2460B9',
            boxShadow: '0 4px 12px rgba(36, 96, 185, 0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', color: '#334155', fontWeight: 700 }}>कुल नागरिक सेवाहरू</div>
            <div style={{ fontSize: '26px', fontWeight: 900, color: '#0F172A', margin: '3px 0' }}>
              {toNepaliDigits(totalCount)} <span style={{ fontSize: '14px', fontWeight: 700, color: '#475569' }}>सेवा</span>
            </div>
            <div style={{ fontSize: '12px', color: '#19478C', fontWeight: 700 }}>पालिका तथा वडा एकीकृत सूची</div>
          </div>
          <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: '#2460B9', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(36, 96, 185, 0.25)' }}>
            <FileText size={22} />
          </div>
        </div>

        <div
          className="badapatra-kpi-card"
          style={{
            background: 'linear-gradient(135deg, #FFFFFF 0%, #ECFDF5 100%)',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #A7F3D0',
            borderLeft: '5px solid #047857',
            boxShadow: '0 4px 12px rgba(4, 120, 87, 0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', color: '#334155', fontWeight: 700 }}>{toNepaliDigits(totalWards)} वटा वडा कार्यालय</div>
            <div style={{ fontSize: '26px', fontWeight: 900, color: '#0F172A', margin: '3px 0' }}>
              {toNepaliDigits(wardCount)} <span style={{ fontSize: '14px', fontWeight: 700, color: '#475569' }}>सेवाहरू</span>
            </div>
            <div style={{ fontSize: '12px', color: '#047857', fontWeight: 700 }}>वडा तहमा प्रत्यक्ष सिफारिस</div>
          </div>
          <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: '#047857', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(4, 120, 87, 0.25)' }}>
            <Building size={22} />
          </div>
        </div>

        <div
          className="badapatra-kpi-card"
          style={{
            background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFBEB 100%)',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #FDE68A',
            borderLeft: '5px solid #D97706',
            boxShadow: '0 4px 12px rgba(217, 119, 6, 0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', color: '#334155', fontWeight: 700 }}>निःशुल्क नागरिक सेवा</div>
            <div style={{ fontSize: '26px', fontWeight: 900, color: '#0F172A', margin: '3px 0' }}>
              {toNepaliDigits(freeCount || summary?.freeServicesCount || 0)} <span style={{ fontSize: '14px', fontWeight: 700, color: '#475569' }}>सेवा</span>
            </div>
            <div style={{ fontSize: '12px', color: '#B45309', fontWeight: 700 }}>कुनै शुल्क नलाग्ने सेवा</div>
          </div>
          <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: '#D97706', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(217, 119, 6, 0.25)' }}>
            <Coins size={22} />
          </div>
        </div>

        <div
          className="badapatra-kpi-card"
          style={{
            background: 'linear-gradient(135deg, #FFFFFF 0%, #FEF2F2 100%)',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #FECACA',
            borderLeft: '5px solid #DC143C',
            boxShadow: '0 4px 12px rgba(220, 20, 60, 0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', color: '#334155', fontWeight: 700 }}>सोही दिन सेवा प्रवाह</div>
            <div style={{ fontSize: '26px', fontWeight: 900, color: '#0F172A', margin: '3px 0' }}>
              {toNepaliDigits(sameDayCount || totalCount)} <span style={{ fontSize: '14px', fontWeight: 700, color: '#475569' }}>सेवा</span>
            </div>
            <div style={{ fontSize: '12px', color: '#B91C1C', fontWeight: 700 }}>द्रुत नागरिक सेवा ग्यारेन्टी</div>
          </div>
          <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: '#DC143C', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(220, 20, 60, 0.25)' }}>
            <Clock size={22} />
          </div>
        </div>
      </div>

      {/* Two-Line Tab Navigation & Filter Bar (Nepal Gov DoIT Standard) */}
      <div
        className="no-print"
        style={{
          background: '#FFFFFF',
          borderRadius: '12px',
          border: '1px solid #E2E8F0',
          overflow: 'hidden',
          boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)',
        }}
      >
        {/* Row 1: Two-Line Official Category Tabs */}
        <div className="badapatra-tabs-grid">
          {[
            {
              key: 'all' as const,
              title: 'सबै नागरिक सेवा',
              subtitle: 'पालिका र वडा एकीकृत सूची',
              count: totalCount,
              icon: <FileText size={16} />,
            },
            {
              key: 'ward' as const,
              title: 'वडा कार्यालय सेवा',
              subtitle: `वडा नं. १ देखि ${toNepaliDigits(totalWards)} सम्म`,
              count: wardCount,
              icon: <Building size={16} />,
            },
            {
              key: 'palika' as const,
              title: 'गाउँकार्यपालिका केन्द्र',
              subtitle: 'पालिका विषयगत शाखा सेवा',
              count: palikaCount,
              icon: <Landmark size={16} />,
            },
            {
              key: 'free' as const,
              title: 'निःशुल्क सेवा सूची',
              subtitle: 'दस्तुर नलाग्ने सार्वजनिक सेवा',
              count: freeCount,
              icon: <Sparkles size={16} />,
            },
          ].map((tab) => {
            const isActive = selectedScope === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedScope(tab.key)}
                className={`badapatra-tab-btn ${isActive ? 'active' : ''}`}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', minWidth: 0 }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: isActive ? 'rgba(255,255,255,0.2)' : '#EFF6FF',
                      color: isActive ? '#FFFFFF' : '#2460B9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '1px',
                    }}
                  >
                    {tab.icon}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 800, color: isActive ? '#FFFFFF' : '#0F172A', lineHeight: 1.3 }}>
                      {tab.title}
                    </div>
                    <div style={{ fontSize: '11.5px', fontWeight: 500, color: isActive ? 'rgba(255,255,255,0.86)' : '#475569', lineHeight: 1.35, marginTop: '2px' }}>
                      {tab.subtitle}
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    background: isActive ? 'rgba(255,255,255,0.22)' : '#EFF6FF',
                    color: isActive ? '#FFFFFF' : '#19478C',
                    border: isActive ? '1px solid rgba(255,255,255,0.35)' : '1px solid #BFDBFE',
                    padding: '2px 9px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 800,
                    flexShrink: 0,
                  }}
                >
                  {toNepaliDigits(tab.count)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Search, Ward & Category Filters */}
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: '#FFFFFF',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            alignItems: 'center',
          }}
        >
          {/* Search */}
          <div style={{ flex: '1 1 280px', position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
            <input
              type="text"
              className="dt-input"
              style={{
                paddingLeft: '36px',
                height: '40px',
                fontSize: '13.5px',
                borderColor: '#CBD5E1',
                color: '#0F172A',
                fontFamily: 'inherit',
              }}
              placeholder="सेवाको नाम, आवश्यक कागजात, अधिकारी वा शाखा खोज्नुहोस्..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Ward Selector */}
          <select
            className="dt-select"
            value={selectedWard}
            onChange={(e) => setSelectedWard(e.target.value)}
            style={{
              height: '40px',
              minWidth: '185px',
              fontSize: '13px',
              fontWeight: 600,
              color: '#0F172A',
              borderColor: selectedWard !== 'all' ? '#2460B9' : '#CBD5E1',
              backgroundColor: selectedWard !== 'all' ? '#EFF6FF' : '#FFFFFF',
              fontFamily: 'inherit',
            }}
          >
            {wardOptions.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>

          {/* Category Select */}
          {categories.length > 0 && (
            <select
              className="dt-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{
                height: '40px',
                minWidth: '175px',
                fontSize: '13px',
                fontWeight: 600,
                color: '#0F172A',
                borderColor: selectedCategory !== 'all' ? '#2460B9' : '#CBD5E1',
                backgroundColor: selectedCategory !== 'all' ? '#EFF6FF' : '#FFFFFF',
                fontFamily: 'inherit',
              }}
            >
              <option value="all">सबै वर्ग / शाखा</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}

          {(searchTerm || selectedScope !== 'all' || selectedWard !== 'all' || selectedCategory !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedScope('all');
                setSelectedWard('all');
                setSelectedCategory('all');
              }}
              style={{
                height: '40px',
                padding: '0 12px',
                borderRadius: '8px',
                border: '1px solid #FECACA',
                background: '#FEF2F2',
                color: '#991B1B',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              फिल्टर रिसेट
            </button>
          )}

          <div style={{ fontSize: '12.5px', color: '#475569', fontWeight: 600, marginLeft: 'auto' }}>
            फेला परेका: <strong style={{ color: '#19478C' }}>{toNepaliDigits(filteredServices.length)}</strong> सेवा
          </div>
        </div>
      </div>

      {/* Services List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {isLoading ? (
          <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', textAlign: 'center', padding: '3.5rem', color: '#475569', fontWeight: 600 }}>
            डिजिटल नागरिक वडापत्र विवरण लोड हुँदैछ...
          </div>
        ) : filteredServices.length === 0 ? (
          <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', textAlign: 'center', padding: '3.5rem', color: '#475569' }}>
            <p style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.4rem' }}>
              खोजिएको शब्द वा छनोट अनुसार कुनै सेवा फेला परेन।
            </p>
            <p style={{ fontSize: '0.85rem', color: '#64748B', margin: 0 }}>
              कृपया खोज शब्द परिवर्तन गर्नुहोस् वा फिल्टर रिसेट गर्नुहोस्।
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedScope('all');
                setSelectedWard('all');
                setSelectedCategory('all');
              }}
              style={{
                marginTop: '1rem',
                padding: '7px 16px',
                borderRadius: '8px',
                backgroundColor: '#2460B9',
                color: '#FFFFFF',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              फिल्टर रिसेट गर्नुहोस्
            </button>
          </div>
        ) : (
          badapatraPagination.paginatedItems.map((service: CitizenCharterService, idx: number) => {
            const isExpanded = expandedServiceId === service.id;
            const docList = Array.isArray(service.requiredDocuments) ? service.requiredDocuments : [];
            const serialNo = badapatraPagination.startIndex + idx + 1;

            return (
              <div
                key={service.id}
                className="badapatra-service-card"
                style={{
                  padding: '1.15rem 1.25rem',
                  borderRadius: '14px',
                  border: isExpanded ? '1.5px solid #2460B9' : '1px solid #E2E8F0',
                  borderLeft: `5px solid ${service.isWardLevel ? '#047857' : '#2460B9'}`,
                  boxShadow: isExpanded ? '0 10px 24px rgba(36, 96, 185, 0.1)' : '0 2px 6px rgba(15, 23, 42, 0.03)',
                  backgroundColor: '#FFFFFF',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    cursor: 'pointer',
                    userSelect: 'none',
                    gap: '1rem',
                  }}
                  onClick={() => setExpandedServiceId(isExpanded ? null : service.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9rem', flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '10px',
                        backgroundColor: service.isWardLevel ? '#ECFDF5' : '#EFF6FF',
                        color: service.isWardLevel ? '#047857' : '#2460B9',
                        border: `1px solid ${service.isWardLevel ? '#A7F3D0' : '#BFDBFE'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}
                    >
                      <FileText size={20} />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            background: '#F1F5F9',
                            color: '#19478C',
                            border: '1px solid #CBD5E1',
                            fontSize: '11.5px',
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: '6px',
                          }}
                        >
                          सेवा #{toNepaliDigits(serialNo)}
                        </span>
                        <h3 className="badapatra-service-title">
                          {service.name}
                        </h3>
                        <span
                          style={{
                            background: service.isWardLevel ? '#ECFDF5' : '#EFF6FF',
                            color: service.isWardLevel ? '#065F46' : '#19478C',
                            border: `1px solid ${service.isWardLevel ? '#A7F3D0' : '#BFDBFE'}`,
                            padding: '2px 10px',
                            borderRadius: '999px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                          }}
                        >
                          {service.isWardLevel ? 'वडा तह' : 'पालिका तह'}
                        </span>
                        {service.wardNo && service.wardNo !== 'all' && (
                          <span
                            style={{
                              background: '#EFF6FF',
                              color: '#2460B9',
                              border: '1px solid #BFDBFE',
                              padding: '2px 10px',
                              borderRadius: '999px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                            }}
                          >
                            वडा नं. {toNepaliDigits(service.wardNo)}
                          </span>
                        )}
                        {service.category && (
                          <span
                            style={{
                              background: '#FFFBEB',
                              color: '#92400E',
                              border: '1px solid #FDE68A',
                              padding: '2px 10px',
                              borderRadius: '999px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                            }}
                          >
                            {service.category}
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '1.25rem',
                          marginTop: '0.55rem',
                          fontSize: '13px',
                          color: '#475569',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <Clock size={14} color="#D97706" />
                          लाग्ने समय: <strong style={{ color: '#0F172A' }}>{service.timeRequired}</strong>
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <Coins size={14} color="#047857" />
                          दस्तुर: <strong style={{ color: '#0F172A' }}>{service.fee}</strong>
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <Building size={14} color="#2460B9" />
                          प्रदायक निकाय: <strong style={{ color: '#19478C' }}>{service.department}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions: Audio, Edit, Delete, Expand */}
                  <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                    <button
                      type="button"
                      title={playingServiceId === service.id ? 'रोक्नुहोस्' : 'नेपाली आवाजमा सुन्नुहोस्'}
                      onClick={(e) => {
                        e.stopPropagation();
                        const docsText = docList.length > 0 ? `आवश्यक कागजातहरू: ${docList.join('। ')}।` : '';
                        const text = `नमस्कार। ${palikaName}को डिजिटल नागरिक वडापत्रमा स्वागत छ। सेवाको नाम: ${service.name}। प्रदायक निकाय: ${service.department}। लाग्ने समय: ${service.timeRequired}। दस्तुर: ${service.fee}। जिम्मेवार अधिकारी: ${service.responsibleOfficial}। ${docsText}`;
                        speakText(text, service.id);
                      }}
                      style={{
                        border: playingServiceId === service.id ? '1px solid #2460B9' : '1px solid #CBD5E1',
                        background: playingServiceId === service.id ? '#EFF6FF' : '#FFFFFF',
                        padding: '7px 10px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        color: playingServiceId === service.id ? '#19478C' : '#475569',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '12px',
                        fontWeight: 700,
                      }}
                    >
                      {isVoiceLoading === service.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : playingServiceId === service.id ? (
                        <Square size={13} fill="#19478C" />
                      ) : (
                        <Volume2 size={15} />
                      )}
                      <span>{isVoiceLoading === service.id ? 'तयार...' : playingServiceId === service.id ? 'रोक्नुहोस्' : 'सुन्नुहोस्'}</span>
                    </button>

                    {!readOnly && (
                      <>
                        <button
                          type="button"
                          title="सम्पादन गर्नुहोस्"
                          onClick={(e) => handleOpenEdit(service, e)}
                          style={{
                            border: '1px solid #BFDBFE',
                            background: '#EFF6FF',
                            padding: '7px 9px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            color: '#19478C',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          title="मेटाउनुहोस्"
                          onClick={(e) => handleDelete(service, e)}
                          style={{
                            border: '1px solid #FECACA',
                            background: '#FEF2F2',
                            padding: '7px 9px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            color: '#B91C1C',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      title={isExpanded ? 'संक्षिप्त गर्नुहोस्' : 'विस्तृत हेर्नुहोस्'}
                      style={{
                        border: '1px solid #CBD5E1',
                        background: isExpanded ? '#EFF6FF' : '#F8FAFC',
                        padding: '7px 9px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        color: isExpanded ? '#2460B9' : '#475569',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {isExpanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div
                    style={{
                      marginTop: '1.1rem',
                      paddingTop: '1.1rem',
                      borderTop: '1px solid #E2E8F0',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                      gap: '1.25rem',
                    }}
                  >
                    <div>
                      <h4
                        style={{
                          fontSize: '14px',
                          fontWeight: 800,
                          color: '#19478C',
                          margin: '0 0 0.6rem 0',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <CheckSquare size={16} color="#2460B9" />
                        <span>आवश्यक कागजात तथा प्रमाणहरू:</span>
                      </h4>
                      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                        {docList.map((doc, dIdx) => (
                          <li
                            key={dIdx}
                            style={{
                              fontSize: '13.5px',
                              padding: '0.32rem 0',
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '0.5rem',
                              color: '#1E293B',
                              lineHeight: 1.5,
                            }}
                          >
                            <span style={{ color: '#2460B9', fontWeight: 900 }}>•</span>
                            <span>{doc}</span>
                          </li>
                        ))}
                      </ul>

                      {service.procedure && (
                        <div
                          style={{
                            marginTop: '0.85rem',
                            padding: '10px 14px',
                            backgroundColor: '#EFF6FF',
                            border: '1px solid #BFDBFE',
                            borderLeft: '3px solid #2460B9',
                            borderRadius: '8px',
                            fontSize: '13px',
                            color: '#19478C',
                            lineHeight: 1.45,
                          }}
                        >
                          <strong>सेवा प्रक्रिया:</strong> {service.procedure}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.75rem',
                        backgroundColor: '#F8FAFC',
                        padding: '1.15rem 1.25rem',
                        borderRadius: '10px',
                        border: '1px solid #CBD5E1',
                        borderTop: '3px solid #2460B9',
                        height: 'fit-content',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', color: '#334155' }}>
                        <UserCheck size={16} color="#2460B9" />
                        <span>
                          जिम्मेवार अधिकारी: <strong style={{ color: '#0F172A' }}>{service.responsibleOfficial}</strong>
                        </span>
                      </div>

                      {service.grievanceOfficial && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', color: '#334155' }}>
                          <ShieldAlert size={16} color="#DC143C" />
                          <span>
                            गुनासो सुन्ने अधिकारी: <strong style={{ color: '#0F172A' }}>{service.grievanceOfficial}</strong>
                          </span>
                        </div>
                      )}

                      {service.roomNo && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', color: '#334155' }}>
                          <MapPin size={16} color="#047857" />
                          <span>
                            सेवा प्रवाह कक्ष: <strong style={{ color: '#0F172A' }}>{service.roomNo}</strong>
                          </span>
                        </div>
                      )}

                      <div style={{ marginTop: '4px', paddingTop: '8px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '12.5px', color: '#475569', fontWeight: 600 }}>गुनासो तथा सोधपुछ:</span>
                        <a
                          href={`tel:${palikaPhone}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '13px',
                            fontWeight: 800,
                            color: '#19478C',
                            textDecoration: 'none',
                          }}
                        >
                          <PhoneCall size={13} />
                          <span>{toNepaliDigits(palikaPhone)}</span>
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
        <Pagination
          currentPage={badapatraPagination.currentPage}
          totalPages={badapatraPagination.totalPages}
          totalItems={badapatraPagination.totalItems}
          pageSize={badapatraPagination.pageSize}
          startIndex={badapatraPagination.startIndex}
          endIndex={badapatraPagination.endIndex}
          onPageChange={badapatraPagination.setCurrentPage}
          onPageSizeChange={badapatraPagination.setPageSize}
        />
      </div>

      {/* Add / Edit Service Modal (Admin Only) */}
      {!readOnly && isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
              border: '1px solid #e2e8f0',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: '#f8fafc',
                borderTopLeftRadius: '16px',
                borderTopRightRadius: '16px',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  {modalMode === 'create' ? 'नयाँ नागरिक बडापत्र सेवा थप्नुहोस्' : 'बडापत्र सेवा सम्पादन / अद्यावधिक'}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  नागरिकलाई प्रवाह गरिने सेवा, दस्तुर, समय तथा कागजातहरूको विवरण
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitForm} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Service Name */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  सेवाको नाम *
                </label>
                <input
                  type="text"
                  required
                  className="dt-input"
                  style={{ width: '100%', height: '40px' }}
                  placeholder="जस्तै: फरक जन्म मिति सिफारिस, धारा जडान, व्यवसाय दर्ता"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              {/* Scope & Ward Selection */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    क्षेत्र / तह *
                  </label>
                  <select
                    className="dt-select"
                    style={{ width: '100%', height: '40px' }}
                    value={formData.isWardLevel ? 'ward' : 'palika'}
                    onChange={(e) => {
                      const isWard = e.target.value === 'ward';
                      setFormData({
                        ...formData,
                        isWardLevel: isWard,
                        category: isWard ? 'वडा कार्यालय' : 'प्रशासन तथा योजना शाखा',
                        department: isWard ? 'वडा कार्यालय' : 'गाउँपालिका केन्द्र',
                        responsibleOfficial: isWard ? 'वडा सचिव / वडा अध्यक्ष' : 'शाखा प्रमुख',
                        roomNo: isWard ? 'वडा प्रशासन कक्ष' : 'प्रशासन कक्ष',
                      });
                    }}
                  >
                    <option value="ward">वडा कार्यालय तह</option>
                    <option value="palika">गाउँपालिका केन्द्र तह</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    वडा छनोट
                  </label>
                  <select
                    className="dt-select"
                    style={{ width: '100%', height: '40px' }}
                    disabled={!formData.isWardLevel}
                    value={formData.wardNo}
                    onChange={(e) => setFormData({ ...formData, wardNo: e.target.value === 'all' ? 'all' : Number(e.target.value) })}
                  >
                    {wardOptions.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Category & Department */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    शाखा / वर्ग
                  </label>
                  <input
                    type="text"
                    className="dt-input"
                    style={{ width: '100%', height: '40px' }}
                    placeholder="जस्तै: वडा कार्यालय, योजना तथा प्रशासन"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    सेवा प्रदायक आधिकारिक शाखा / निकाय
                  </label>
                  <select
                    className="dt-select"
                    style={{ width: '100%', height: '40px' }}
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  >
                    <option value="वडा कार्यालय">वडा कार्यालय (सबै वडा)</option>
                    <option value="गाउँपालिका केन्द्र">गाउँपालिका केन्द्र</option>
                    {withCurrentOption(formData.department).map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Fee & Time Required */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    लाग्ने दस्तुर *
                  </label>
                  <input
                    type="text"
                    required
                    className="dt-input"
                    style={{ width: '100%', height: '40px' }}
                    placeholder="जस्तै: निःशुल्क वा रु. १०० ।"
                    value={formData.fee}
                    onChange={(e) => setFormData({ ...formData, fee: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    लाग्ने समय *
                  </label>
                  <input
                    type="text"
                    required
                    className="dt-input"
                    style={{ width: '100%', height: '40px' }}
                    placeholder="जस्तै: सोही दिन, २ घण्टा भित्र, बढीमा ३ दिन"
                    value={formData.timeRequired}
                    onChange={(e) => setFormData({ ...formData, timeRequired: e.target.value })}
                  />
                </div>
              </div>

              {/* Responsible Official & Room No */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    जिम्मेवार अधिकारी
                  </label>
                  <input
                    type="text"
                    className="dt-input"
                    style={{ width: '100%', height: '40px' }}
                    placeholder="जस्तै: वडा अध्यक्ष/वडा सचिव"
                    value={formData.responsibleOfficial}
                    onChange={(e) => setFormData({ ...formData, responsibleOfficial: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    सेवा प्रवाह कक्ष / कोठा
                  </label>
                  <input
                    type="text"
                    className="dt-input"
                    style={{ width: '100%', height: '40px' }}
                    placeholder="जस्तै: वडा प्रशासन कक्ष, कोठा नं २"
                    value={formData.roomNo}
                    onChange={(e) => setFormData({ ...formData, roomNo: e.target.value })}
                  />
                </div>
              </div>

              {/* Required Documents */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  आवश्यक कागजातहरू (प्रत्येक बुँदा नयाँ लाइनमा)
                </label>
                <textarea
                  rows={4}
                  className="dt-input"
                  style={{ width: '100%', padding: '10px', fontSize: '0.85rem' }}
                  placeholder="१) व्यहोरा खुल्ने निवेदन&#10;२) नागरिकता प्रमाणपत्रको प्रतिलिपि&#10;३) मालपोत कर तिरेको रसिद"
                  value={formData.requiredDocuments}
                  onChange={(e) => setFormData({ ...formData, requiredDocuments: e.target.value })}
                />
              </div>

              {/* Procedure */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  सेवा प्राप्त गर्ने प्रक्रिया वा थप कैफियत
                </label>
                <textarea
                  rows={2}
                  className="dt-input"
                  style={{ width: '100%', padding: '10px', fontSize: '0.85rem' }}
                  placeholder="फारम भरी आवश्यक कागजात संलग्न गरी कार्यालयमा पेश गर्ने।"
                  value={formData.procedure}
                  onChange={(e) => setFormData({ ...formData, procedure: e.target.value })}
                />
              </div>

              {/* Modal Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    fontWeight: 600,
                    cursor: 'pointer',
                    color: '#475569',
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  style={{
                    padding: '8px 22px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: isSaving ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Save size={16} />
                  <span>{isSaving ? 'सुरक्षित हुँदैछ...' : modalMode === 'create' ? 'सेवा थप्नुहोस्' : 'अद्यावधिक गर्नुहोस्'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
      {confirmModal}
    </div>
  );
};

export default BadapatraPage;

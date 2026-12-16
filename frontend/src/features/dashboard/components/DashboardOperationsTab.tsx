import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Layers,
  Users,
  FileCheck2,
  TrendingUp,
  Building2,
  Sprout,
  HeartPulse,
  GraduationCap,
  Compass,
  AlertTriangle,
  FolderGit2,
  Database,
  Inbox,
  FileText,
  Briefcase,
  Scale,
  HeartHandshake,
  BookOpen,
  HardHat,
  Banknote,
  Siren,
  UserCheck,
  ShoppingCart,
  Baby,
  Loader2,
  Home,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Landmark,
  Edit3,
} from 'lucide-react';
import { toNepaliDigits } from '../../../utils/nepaliDigits';

const LazyHouseholdRegistryTab = React.lazy(() => import('../../citizen-portal/components/HouseholdRegistryTab'));

// ── Animated Counter Hook ─────────────────────────────────────────────────────
function useAnimatedCounter(target: number, duration = 1200) {
  const [count, setCount] = useState(target);
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    if (target === undefined || target === null) return;
    let start: number | null = null;
    const initial = 0;
    const step = (timestamp: number) => {
      if (!start) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(initial + eased * (target - initial)));
      if (progress < 1) {
        animRef.current = requestAnimationFrame(step);
      } else {
        setCount(target);
      }
    };
    animRef.current = requestAnimationFrame(step);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [target, duration]);

  return count;
}

// ── Sector Stat Card ──────────────────────────────────────────────────────────
interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  subLabel?: string;
  subValue?: number | string;
  color: string;
  bgColor: string;
  borderColor: string;
  loading: boolean;
  link?: string;
  previewDetails?: { label: string; value: string | number; highlight?: boolean }[];
  readOnly?: boolean;
}

// ── Quick Preview Modal ────────────────────────────────────────────────────────
const QuickPreviewModal: React.FC<{
  open: boolean;
  onClose: () => void;
  card: StatCardProps;
}> = ({ open, onClose, card }) => {
  if (!open) return null;
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        animation: 'fadeIn 0.2s ease',
      }}
    >
      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(24px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}</style>
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#ffffff',
          borderRadius: '20px',
          boxShadow: '0 24px 64px rgba(0,0,0,0.18)',
          width: '100%', maxWidth: '420px',
          overflow: 'hidden',
          animation: 'slideUp 0.25s cubic-bezier(0.4,0,0.2,1)',
          position: 'relative',
        }}
      >
        {/* Header bar */}
        <div style={{
          background: `linear-gradient(135deg, ${card.color}18, ${card.bgColor})`,
          borderBottom: `1.5px solid ${card.borderColor}44`,
          padding: '1.25rem 1.5rem',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '44px', height: '44px', borderRadius: '12px',
              background: card.bgColor, display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 4px 12px ${card.borderColor}44`,
            }}>
              {card.icon}
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {card.label}
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
                {toNepaliDigits(card.value)}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', color: '#64748b' }}
          >✕</button>
        </div>

        {/* Detail rows */}
        <div style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {/* Sub info */}
          {card.subLabel && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.85rem', background: `${card.bgColor}`, borderRadius: '10px', border: `1px solid ${card.borderColor}33` }}>
              <span style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>{card.subLabel}</span>
              <span style={{ fontSize: '0.88rem', fontWeight: 800, color: card.color }}>{toNepaliDigits(card.subValue)}</span>
            </div>
          )}

          {/* Extra preview details */}
          {card.previewDetails && card.previewDetails.map((d, i) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '0.55rem 0.85rem',
              background: d.highlight ? `${card.color}0f` : '#f8fafc',
              borderRadius: '8px',
              border: d.highlight ? `1px solid ${card.borderColor}55` : '1px solid #f1f5f9',
            }}>
              <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 500 }}>{d.label}</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: d.highlight ? card.color : '#0f172a' }}>
                {toNepaliDigits(d.value)}
              </span>
            </div>
          ))}
        </div>

        {/* Footer */}
        {card.link && !card.readOnly && (
          <div style={{ padding: '0 1.5rem 1.25rem' }}>
            <Link
              to={card.link}
              onClick={onClose}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                width: '100%', padding: '0.75rem',
                background: `linear-gradient(135deg, ${card.color}, ${card.borderColor})`,
                color: '#ffffff', fontWeight: 700, fontSize: '0.9rem',
                borderRadius: '12px', textDecoration: 'none',
                boxShadow: `0 4px 12px ${card.borderColor}44`,
                transition: 'opacity 0.2s',
              }}
              onMouseEnter={e => (e.currentTarget.style.opacity = '0.9')}
              onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
            >
              <ExternalLink size={16} />
              विस्तृत हेर्नुहोस् →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

const StatCard: React.FC<StatCardProps> = (props) => {
  const { icon, label, value, subLabel, subValue, color, bgColor, borderColor, loading, link, previewDetails, readOnly } = props;
  const animated = useAnimatedCounter(value, 1100);
  const [hovered, setHovered] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const inner = (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={(e) => {
        e.preventDefault();
        setPreviewOpen(true);
      }}
      style={{
        background: hovered ? `linear-gradient(135deg, ${bgColor}, #ffffff)` : '#ffffff',
        borderRadius: '16px',
        border: `1.5px solid ${hovered ? borderColor : '#e8edf5'}`,
        padding: '1.1rem 1.2rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: hovered ? `0 10px 24px ${borderColor}33` : '0 2px 8px rgba(0,0,0,0.03)',
        transform: hovered ? 'translateY(-3px)' : 'none',
        cursor: 'pointer',
        position: 'relative',
        overflow: 'hidden',
        height: '100%',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0, left: 0, right: 0,
          height: '3px',
          background: `linear-gradient(90deg, ${color}, ${borderColor})`,
          borderRadius: '16px 16px 0 0',
        }}
      />
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.25rem' }}>
            {label}
          </div>
          {loading ? (
            <div style={{ height: '2rem', width: '75px', background: 'linear-gradient(90deg,#f1f5f9,#e2e8f0,#f1f5f9)', backgroundSize: '200% 100%', borderRadius: '8px', animation: 'shimmer 1.4s infinite' }} />
          ) : (
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
              {toNepaliDigits(animated)}
            </div>
          )}
        </div>
        <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: bgColor, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: `0 2px 8px ${borderColor}44` }}>
          {icon}
        </div>
      </div>
      {subLabel && (
        <div style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: color, display: 'inline-block', flexShrink: 0 }} />
          {loading ? (
            <span style={{ display: 'inline-block', width: '90px', height: '0.65rem', background: '#f1f5f9', borderRadius: '4px' }} />
          ) : (
            <span>{subLabel}: <strong style={{ color, fontWeight: 700 }}>{toNepaliDigits(subValue)}</strong></span>
          )}
        </div>
      )}
      {/* Click hint */}
      {hovered && link && !readOnly && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', color: color, fontWeight: 700, marginTop: '0.25rem' }}>
          <ExternalLink size={12} /> विस्तृत हेर्नुहोस्
        </div>
      )}
    </div>
  );

  return (
    <>
      <QuickPreviewModal open={previewOpen} onClose={() => setPreviewOpen(false)} card={props} />
      <div style={{ display: 'block', cursor: 'pointer' }}>{inner}</div>
    </>
  );
};

export interface DashboardOperationsTabProps {
  stats: Record<string, any>;
  loading: boolean;
  dbWards: any[];
  palikaName: string;
  totalWardsCount: number;
  readOnly?: boolean;
  settings: any;
  isPanchpokhari: boolean;
  profile: any;
}

export const DashboardOperationsTab: React.FC<DashboardOperationsTabProps> = ({
  stats,
  loading,
  dbWards,
  palikaName,
  totalWardsCount,
  readOnly = false,
  settings,
  isPanchpokhari,
  profile,
}) => {
  const sectorCards: StatCardProps[] = [
    {
      icon: <GraduationCap size={22} color="#2563eb" />,
      label: 'विद्यालय संख्या',
      value: stats.totalSchools ?? 0,
      subLabel: 'जम्मा विद्यार्थी',
      subValue: stats.totalStudents ?? 0,
      color: '#2563eb',
      bgColor: '#eff6ff',
      borderColor: '#3b82f6',
      loading,
      link: '/education',
    },
    {
      icon: <Users size={22} color="#0284c7" />,
      label: 'विद्यार्थी संख्या',
      value: stats.totalStudents ?? 0,
      subLabel: 'छात्रा / छात्र',
      subValue: `${(stats.femaleStudents ?? 0).toLocaleString()} / ${(stats.maleStudents ?? 0).toLocaleString()}`,
      color: '#0284c7',
      bgColor: '#f0f9ff',
      borderColor: '#38bdf8',
      loading,
      link: '/education',
    },
    {
      icon: <BookOpen size={22} color="#7c3aed" />,
      label: 'शिक्षक संख्या',
      value: stats.totalTeachers ?? 0,
      subLabel: 'विद्यालय संख्या',
      subValue: stats.totalSchools ?? 0,
      color: '#7c3aed',
      bgColor: '#f5f3ff',
      borderColor: '#8b5cf6',
      loading,
      link: '/education',
    },
    {
      icon: <HeartPulse size={22} color="#dc2626" />,
      label: 'स्वास्थ्य संस्था',
      value: stats.totalHealthFacilities ?? 0,
      subLabel: 'कुल बिरामी दर्ता',
      subValue: stats.totalPatients ?? 0,
      color: '#dc2626',
      bgColor: '#fef2f2',
      borderColor: '#f87171',
      loading,
      link: '/health',
      previewDetails: [
        { label: 'स्वास्थ्य संस्थाहरू', value: stats.totalHealthFacilities ?? 0, highlight: true },
        { label: 'दर्ता बिरामी संख्या', value: stats.totalPatients ?? 0 },
        { label: 'सेवा क्षेत्र', value: `${toNepaliDigits(profile?.totalWards || dbWards.length || 0)} वडाहरू` },
        { label: 'स्वास्थ्य कार्यक्रम', value: 'आमा सुरक्षा, खोप, स्वास्थ्य बीमा' },
      ],
    },
    {
      icon: <Inbox size={22} color="#f97316" />,
      label: 'दर्ता संख्या',
      value: stats.totalDarta ?? 0,
      subLabel: 'कागजविहीन डिजिटल दर्ता',
      subValue: `${stats.totalDarta ?? 0} प्रमाणित`,
      color: '#f97316',
      bgColor: '#fff7ed',
      borderColor: '#fb923c',
      loading,
      link: '/darta-chalani',
      previewDetails: [
        { label: 'दर्ता संख्या', value: stats.totalDarta ?? 0, highlight: true },
        { label: 'चलानी संख्या', value: stats.totalChalani ?? 0, highlight: true },
        { label: 'कुल दर्ता+चलानी', value: (stats.totalDarta ?? 0) + (stats.totalChalani ?? 0) },
        { label: 'अवस्था', value: 'कागजविहीन डिजिटल प्रणाली' },
      ],
    },
    {
      icon: <FileText size={22} color="#ea580c" />,
      label: 'चलानी संख्या',
      value: stats.totalChalani ?? 0,
      subLabel: 'कुल दर्ता+चलानी',
      subValue: (stats.totalDarta ?? 0) + (stats.totalChalani ?? 0),
      color: '#ea580c',
      bgColor: '#fff7ed',
      borderColor: '#f97316',
      loading,
      link: '/darta-chalani',
      previewDetails: [
        { label: 'चलानी संख्या', value: stats.totalChalani ?? 0, highlight: true },
        { label: 'दर्ता संख्या', value: stats.totalDarta ?? 0 },
        { label: 'प्रणाली', value: 'e-Darta Integration' },
      ],
    },
    {
      icon: <Briefcase size={22} color="#6366f1" />,
      label: 'व्यवसाय दर्ता',
      value: stats.totalBusinesses ?? 0,
      subLabel: 'सक्रिय व्यवसाय',
      subValue: stats.activeBusinesses ?? 0,
      color: '#6366f1',
      bgColor: '#eef2ff',
      borderColor: '#818cf8',
      loading,
      link: '/businesses',
      previewDetails: [
        { label: 'दर्ता व्यवसायहरू', value: stats.totalBusinesses ?? 0, highlight: true },
        { label: 'सक्रिय व्यवसाय', value: stats.activeBusinesses ?? 0 },
        { label: 'निष्क्रिय', value: Math.max(0, (stats.totalBusinesses ?? 0) - (stats.activeBusinesses ?? 0)) },
        { label: 'वार्षिक नवीकरण', value: 'अनिवार्य (मसान्त असार)' },
      ],
    },
    {
      icon: <Baby size={22} color="#0ea5e9" />,
      label: 'व्यक्तिगत घटना',
      value: stats.totalVitalEvents ?? 0,
      subLabel: 'जन्म दर्ता (कुल)',
      subValue: stats.totalBirths ?? 0,
      color: '#0ea5e9',
      bgColor: '#f0f9ff',
      borderColor: '#38bdf8',
      loading,
      link: '/vital-events',
      previewDetails: [
        { label: 'कुल घटना', value: stats.totalVitalEvents ?? 0, highlight: true },
        { label: '🍼 जन्म दर्ता', value: stats.totalBirths ?? 0, highlight: true },
        { label: '⚰️ मृत्यु दर्ता', value: stats.totalDeaths ?? 0 },
        { label: '💍 विवाह दर्ता', value: stats.totalMarriages ?? 0 },
        { label: '📋 सम्बन्ध विच्छेद', value: stats.totalDivorces ?? 0 },
        { label: '🏠 बसाइँसराइ (बाहिर)', value: stats.totalMigrationOut ?? 0 },
      ],
    },
    {
      icon: <HeartHandshake size={22} color="#059669" />,
      label: 'सामाजिक सुरक्षा',
      value: stats.totalSocialSecurityBeneficiaries ?? 0,
      subLabel: 'सक्रिय लाभग्राही',
      subValue: stats.activeBeneficiaries ?? 0,
      color: '#059669',
      bgColor: '#ecfdf5',
      borderColor: '#34d399',
      loading,
      link: '/vital-events?tab=beneficiaries',
      previewDetails: [
        { label: 'कुल लाभग्राही', value: stats.totalSocialSecurityBeneficiaries ?? 0, highlight: true },
        { label: 'सक्रिय लाभग्राही', value: stats.activeBeneficiaries ?? 0 },
        { label: 'भत्ता प्रकार', value: 'ज्येष्ठ, एकल, अपाङ्ग, बालबालिका' },
        { label: 'वितरण माध्यम', value: 'बैंक खाता (DBT)' },
      ],
    },
    {
      icon: <Sprout size={22} color="#16a34a" />,
      label: 'किसान लगत',
      value: stats.totalFarmers ?? 0,
      subLabel: 'डिजिटल किसान कार्ड',
      subValue: stats.totalFarmers ?? 0,
      color: '#16a34a',
      bgColor: '#f0fdf4',
      borderColor: '#4ade80',
      loading,
      link: '/agriculture',
      previewDetails: [
        { label: 'दर्ता किसान', value: stats.totalFarmers ?? 0, highlight: true },
        { label: 'डिजिटल किसान कार्ड', value: stats.totalFarmers ?? 0 },
        { label: 'माटो परीक्षण (N-P-K)', value: 'उपलब्ध' },
        { label: 'अनुदान कार्यक्रम', value: 'कृषि आधुनिकीकरण' },
      ],
    },
    {
      icon: <HardHat size={22} color="#d97706" />,
      label: 'घर-नक्सा',
      value: stats.totalBuildingPermits ?? 0,
      subLabel: 'सम्पन्न / प्रक्रियामा',
      subValue: `${stats.approvedPermits ?? 0} पास / ${stats.pendingPermits ?? 0} निवेदन`,
      color: '#d97706',
      bgColor: '#fffbeb',
      borderColor: '#fbbf24',
      loading,
      link: '/building-permits',
      previewDetails: [
        { label: 'कुल निवेदन', value: stats.totalBuildingPermits ?? 0, highlight: true },
        { label: 'पास भएका', value: stats.approvedPermits ?? 0 },
        { label: 'प्रक्रियामा', value: stats.pendingPermits ?? 0 },
        { label: 'मापदण्ड', value: 'NBC / DPC भवन संहिता' },
      ],
    },
    {
      icon: <Banknote size={22} color="#15803d" />,
      label: 'राजस्व रसिद',
      value: stats.totalRevenueReceipts ?? 0,
      subLabel: 'कुल संकलन रकम',
      subValue: `रु. ${(stats.totalRevenueAmount ?? 0).toLocaleString()}`,
      color: '#15803d',
      bgColor: '#f0fdf4',
      borderColor: '#22c55e',
      loading,
      link: '/revenue',
      previewDetails: [
        { label: 'कुल रसिद', value: stats.totalRevenueReceipts ?? 0, highlight: true },
        { label: 'संकलन रकम', value: `रु. ${(stats.totalRevenueAmount ?? 0).toLocaleString()}`, highlight: true },
        { label: 'कर प्रकार', value: 'सम्पत्ति, व्यवसाय, मालपोत' },
        { label: 'प्रणाली', value: 'वैज्ञानिक सम्पत्ति मूल्याङ्कन' },
      ],
    },
    {
      icon: <Siren size={22} color="#f59e0b" />,
      label: 'विपद् घटना',
      value: stats.totalDisasterEvents ?? 0,
      subLabel: '२४x७ EOC अभिलेख',
      subValue: `${toNepaliDigits(stats.totalDisasterEvents ?? 0)} घटना व्यवस्थापन`,
      color: '#f59e0b',
      bgColor: '#fffbeb',
      borderColor: '#fcd34d',
      loading,
      link: '/disaster',
      previewDetails: [
        { label: 'दर्ता घटनाहरू', value: stats.totalDisasterEvents ?? 0, highlight: true },
        { label: 'EOC स्थिति', value: '२४x७ सञ्चालनमा' },
        { label: 'प्रभावित क्षेत्र', value: 'पहिरो, बाढी, आगलागी' },
        { label: 'राहत वितरण', value: 'तत्काल प्रतिकार्य' },
      ],
    },
    {
      icon: <Scale size={22} color="#dc2626" />,
      label: 'न्यायिक मुद्दा',
      value: stats.totalJudicialCases ?? 0,
      subLabel: 'विवाद निरुपण इजलास',
      subValue: `${toNepaliDigits(stats.totalJudicialCases ?? 0)} मुद्दा दर्ता`,
      color: '#dc2626',
      bgColor: '#fef2f2',
      borderColor: '#fca5a5',
      loading,
      link: '/judicial',
      previewDetails: [
        { label: 'दर्ता मुद्दाहरू', value: stats.totalJudicialCases ?? 0, highlight: true },
        { label: 'कानुनी आधार', value: 'संविधान धारा २१७' },
        { label: 'इजलास', value: 'न्यायिक समिति' },
        { label: 'विवाद प्रकार', value: 'सामाजिक, परिवारिक' },
      ],
    },
    {
      icon: <UserCheck size={22} color="#0369a1" />,
      label: 'श्रम बैंक',
      value: stats.totalEmploymentRegistrations ?? 0,
      subLabel: 'PMEP १०० दिने रोजगारी',
      subValue: `${toNepaliDigits(stats.totalEmploymentRegistrations ?? 0)} सूचीकृत श्रमिक`,
      color: '#0369a1',
      bgColor: '#f0f9ff',
      borderColor: '#7dd3fc',
      loading,
      link: '/employment',
      previewDetails: [
        { label: 'दर्ता श्रमिकहरू', value: stats.totalEmploymentRegistrations ?? 0, highlight: true },
        { label: 'कार्यक्रम', value: 'PMEP १०० दिने रोजगारी' },
        { label: 'ज्याला दर', value: 'सरकारी मापदण्ड अनुसार' },
        { label: 'रोजगारी क्षेत्र', value: 'पूर्वाधार निर्माण' },
      ],
    },
    {
      icon: <ShoppingCart size={22} color="#7e22ce" />,
      label: 'सार्वजनिक खरिद',
      value: stats.totalProcurements ?? 0,
      subLabel: 'ई-बोलपत्र तथा LOI',
      subValue: `${toNepaliDigits(stats.totalProcurements ?? 0)} ठेक्का प्रक्रिया`,
      color: '#7e22ce',
      bgColor: '#faf5ff',
      borderColor: '#c084fc',
      loading,
      link: '/procurement',
      previewDetails: [
        { label: 'कुल खरिद प्रक्रिया', value: stats.totalProcurements ?? 0, highlight: true },
        { label: 'खरिद माध्यम', value: 'e-GP / PPMO पोर्टल' },
        { label: 'सक्रिय बोलपत्र', value: stats.activeProcurements ?? 0 },
        { label: 'मापदण्ड', value: 'सार्वजनिक खरिद ऐन, २०६३' },
      ],
    },
    {
      icon: <FolderGit2 size={22} color="#8b5cf6" />,
      label: 'विकास योजना',
      value: stats.totalProjects ?? 0,
      subLabel: 'डिजिटल सम्झौता प्रणाली',
      subValue: `${stats.totalProjects ?? 0} योजना सक्रिय`,
      color: '#8b5cf6',
      bgColor: '#f5f3ff',
      borderColor: '#a78bfa',
      loading,
      link: '/projects',
      previewDetails: [
        { label: 'कुल योजनाहरू', value: stats.totalProjects ?? 0, highlight: true },
        { label: 'सक्रिय योजना', value: stats.totalProjects ?? 0 },
        { label: 'बजेट स्रोत', value: 'संघ, प्रदेश, स्थानीय' },
        { label: 'ट्र्याकिङ', value: 'GIS आधारित प्रगति' },
      ],
    },
    {
      icon: <Compass size={22} color="#0d9488" />,
      label: 'पर्यटन तथा सम्पदा',
      value: stats.totalDestinations ?? 0,
      subLabel: 'पर्यटक र होटल',
      subValue: `${stats.totalHotels ?? 0} होटल · ${stats.totalTourists ?? 0} पर्यटक`,
      color: '#0d9488',
      bgColor: '#f0fdfa',
      borderColor: '#5eead4',
      loading,
      link: '/tourism',
      previewDetails: [
        { label: 'पर्यटकीय गन्तव्य', value: stats.totalDestinations ?? 0, highlight: true },
        { label: 'होटल तथा होमस्टे', value: stats.totalHotels ?? 0 },
        { label: 'दर्ता पर्यटक', value: stats.totalTourists ?? 0 },
        { label: 'विशेष आकर्षण', value: settings?.headquarters || palikaName },
      ],
    },
    {
      icon: <Activity size={22} color="#ef4444" />,
      label: 'गुनासो',
      value: stats.totalComplaints ?? 0,
      subLabel: 'सम्बोधन स्थिति',
      subValue: `${Math.max(0, (stats.totalComplaints ?? 0) - (stats.pendingComplaints ?? 0))} फछ्र्यौट · ${stats.pendingComplaints ?? 0} बाँकी`,
      color: '#ef4444',
      bgColor: '#fef2f2',
      borderColor: '#f87171',
      loading,
      link: '/complaints',
      previewDetails: [
        { label: 'कुल उजुरी', value: stats.totalComplaints ?? 0, highlight: true },
        { label: 'फछ्र्यौट भएका', value: Math.max(0, (stats.totalComplaints ?? 0) - (stats.pendingComplaints ?? 0)) },
        { label: 'बाँकी/प्रक्रियामा', value: stats.pendingComplaints ?? 0, highlight: true },
        { label: 'सुनुवाइ माध्यम', value: 'अनलाइन / व्यक्तिगत' },
      ],
    },
    {
      icon: <Landmark size={22} color="#0d9488" />,
      label: 'सहकारी नियमन',
      value: stats.totalCooperatives ?? 0,
      subLabel: 'COPOMIS अनुगमन',
      subValue: `${stats.totalCooperatives ?? 0} संस्था · PEARLS विश्लेषण`,
      color: '#0d9488',
      bgColor: '#f0fdfa',
      borderColor: '#14b8a6',
      loading,
      link: '/app/cooperatives',
      previewDetails: [
        { label: 'दर्ता सहकारी', value: stats.totalCooperatives ?? 0, highlight: true },
        { label: 'सक्रिय संस्था', value: stats.activeCooperatives ?? 0 },
        { label: 'PEARLS विश्लेषण', value: 'तरलता, NPL, जोखिम' },
        { label: 'COPOMIS सिंक', value: 'केन्द्रीय प्रणाली लिंक' },
      ],
    },
  ];

  // Thematic sectors navigation
  const thematicSectors = [
    { label: 'व्यवसाय दर्ता (Businesses)', path: '/businesses', badge: 'Gov SaaS', icon: <Briefcase size={22} color="#6366f1" />, color: '#eef2ff', desc: 'व्यवसाय दर्ता, नवीकरण र डिजिटल प्रमाणपत्र' },
    { label: 'दर्ता तथा चलानी (Darta)', path: '/darta-chalani', badge: 'Gov SaaS', icon: <Inbox size={22} color="#f97316" />, color: '#fff7ed', desc: 'कागजविहीन डिजिटल दर्ता-चलानी' },
    { label: 'सामाजिक सुरक्षा तथा व्यक्तिगत घटना दर्ता (SSIS)', path: '/vital-events', badge: 'Gov SaaS', icon: <HeartHandshake size={22} color="#059669" />, color: '#ecfdf5', desc: 'सामाजिक सुरक्षा भत्ता तथा जन्म, मृत्यु, विवाह, बसाइँसराइ लगत' },
    { label: 'श्रम बैंक तथा PMEP (ESC)', path: '/employment', badge: 'Gov SaaS', icon: <Briefcase size={22} color="#0284c7" />, color: '#f0f9ff', desc: '१०० दिने रोजगारी ग्यारेन्टी' },
    { label: 'किसान लगत र माटो कार्ड', path: '/agriculture', icon: <Sprout size={22} color="#10b981" />, color: '#ecfdf5', desc: 'अनुदान, बाली उत्पादन र माटो परीक्षण कार्ड' },
    { label: 'घर-नक्सा पास (e-BPS)', path: '/building-permits', badge: 'Gov SaaS', icon: <Layers size={22} color="#d97706" />, color: '#fffbeb', desc: 'भवन संहिता (NBC) तथा DPC पास' },
    { label: 'सहकारी नियमन (COPOMIS)', path: '/app/cooperatives', badge: 'Gov SaaS', icon: <Landmark size={22} color="#0d9488" />, color: '#f0fdfa', desc: 'सहकारी दर्ता, PEARLS अनुगमन, दोहोरो ऋण जाँच र COPOMIS सिङ्क' },
    { label: 'स्थानीय कर तथा राजस्व', path: '/revenue', badge: 'Gov SaaS', icon: <TrendingUp size={22} color="#16a34a" />, color: '#f0fdf4', desc: 'वैज्ञानिक सम्पत्ति कर र मलेप रसिद' },
    { label: 'ई-बोलपत्र तथा खरिद', path: '/procurement', badge: 'Gov SaaS', icon: <FileText size={22} color="#ea580c" />, color: '#fff7ed', desc: 'सार्वजनिक खरिद तथा LOI सम्झौता' },
    { label: 'सार्वजनिक जिन्सी (PAMS)', path: '/assets', badge: 'Gov SaaS', icon: <Database size={22} color="#2563eb" />, color: '#eff6ff', desc: 'मलेप फाराम र QR सम्पत्ति ट्र्याकिङ' },
    { label: 'न्यायिक समिति इजलास', path: '/judicial', badge: 'Gov SaaS', icon: <Scale size={22} color="#dc2626" />, color: '#fef2f2', desc: 'संविधान धारा २१७ विवाद निरुपण' },
    { label: 'विपद् राहत केन्द्र (DMIS)', path: '/disaster', icon: <AlertTriangle size={22} color="#f59e0b" />, color: '#fffbeb', desc: '२४x७ EOC र तत्काल राहत वितरण' },
    { label: 'नागरिक ई-सेवा (e-Sifarish)', path: '/citizen-services', icon: <FileCheck2 size={22} color="#14b8a6" />, color: '#f0fdfa', desc: 'सिफारिस र अनलाइन फारम' },
    { label: 'नागरिक बडापत्र', path: '/badapatra', icon: <FileText size={22} color="#6366f1" />, color: '#eef2ff', desc: 'सेवा, दस्तुर र शाखा' },
    { label: 'स्वास्थ्य सेवा', path: '/health', icon: <HeartPulse size={22} color="#ef4444" />, color: '#fef2f2', desc: 'स्वास्थ्य संस्था र जनशक्ति' },
    { label: 'शिक्षा प्रणाली (MunSMS)', path: '/education', icon: <GraduationCap size={22} color="#3b82f6" />, color: '#eff6ff', desc: 'विद्यालय, शिक्षक र विद्यार्थी' },
    { label: 'पर्यटन तथा सम्पदा', path: '/tourism', icon: <Compass size={22} color="#06b6d4" />, color: '#ecfeff', desc: isPanchpokhari ? 'पाँचपोखरी र धार्मिक पदमार्ग' : 'स्थानीय पर्यटकीय स्थल र पदमार्ग' },
    { label: 'विकास योजनाहरू', path: '/projects', icon: <FolderGit2 size={22} color="#8b5cf6" />, color: '#f5f3ff', desc: 'योजना सम्झौता र प्रगति' },
    { label: 'डिजिटल नक्सा (GIS)', path: '/gis-map', icon: <Layers size={22} color="#10b981" />, color: '#ecfdf5', desc: '2D/3D टोपोग्राफी ट्विन' },
    { label: 'गुनासो व्यवस्थापन', path: '/complaints', icon: <Users size={22} color="#dc2626" />, color: '#fef2f2', desc: 'नागरिक उजुरी तथा सम्बोधन' },
    { label: 'खुला तथ्याङ्क', path: '/open-data', icon: <Database size={22} color="#0284c7" />, color: '#f0f9ff', desc: 'बजेट, प्रतिवेदन र सूचक' },
  ];

  return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* ── DEMOGRAPHICS HIGHLIGHTS SECTION ──────────────────────── */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              border: '1.5px solid #e2e8f0',
              padding: '1.5rem 1.75rem',
              boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            }}
          >
            <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.25rem',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  background: '#2563eb',
                  display: 'inline-block',
                }}
              />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                जनसांख्यिकी तथा घरधुरी प्रोफाइल (Demographic & Household Profile)
              </h2>
            </div>
            <p style={{ color: '#64748b', fontSize: '0.82rem', margin: '0.25rem 0 0 0' }}>
              राष्ट्रिय जनगणना २०७८ तथा डिजिटल GPS घरधुरी सर्भेको आधिकारिक प्रमाणित तथ्याङ्क
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            {!readOnly && (
              <Link
                to="/app/profile?tab=demographics"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  color: '#b45309',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  textDecoration: 'none',
                  padding: '0.45rem 0.95rem',
                  background: '#fef3c7',
                  borderRadius: '8px',
                  border: '1px solid #fde68a',
                  boxShadow: '0 2px 6px rgba(217,119,6,0.1)',
                  transition: 'background 0.2s',
                }}
                title="केन्द्रीय पालिका प्रोफाइल सम्पादन गर्नुहोस्"
              >
                <Edit3 size={15} color="#d97706" />
                <span>केन्द्रीय प्रोफाइल सम्पादन</span>
                <ChevronRight size={14} />
              </Link>
            )}

            <Link
              to={readOnly ? "#household-matrix-registry" : "/app/households"}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                color: '#047857',
                fontWeight: 700,
                fontSize: '0.82rem',
                textDecoration: 'none',
                padding: '0.45rem 0.95rem',
                background: '#ecfdf5',
                borderRadius: '8px',
                border: '1px solid #a7f3d0',
                boxShadow: '0 2px 6px rgba(5,150,105,0.1)',
              }}
            >
              <Home size={15} color="#059669" />
              <span>घरधुरी म्याट्रिक्स ({toNepaliDigits(stats.totalHouseholds ?? 0)} घर)</span>
              <ChevronRight size={14} />
            </Link>

            <Link
              to="/profile?tab=demographics"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: '#2563eb',
                fontWeight: 700,
                fontSize: '0.82rem',
                textDecoration: 'none',
                padding: '0.45rem 0.95rem',
                background: '#eff6ff',
                borderRadius: '8px',
                border: '1px solid #bfdbfe',
                transition: 'background 0.2s',
              }}
            >
              <span>विस्तृत जनसांख्यिकी</span>
              <ChevronRight size={14} />
            </Link>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
          {/* कुल जनसंख्या */}
          <div
            style={{
              background: 'linear-gradient(135deg, #f0f9ff 0%, #ffffff 100%)',
              borderRadius: '16px',
              border: '1.5px solid #bae6fd',
              padding: '1.2rem',
              boxShadow: '0 4px 16px rgba(2,132,199,0.06)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, #0284c7, #38bdf8)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0284c7', textTransform: 'uppercase' }}>
                कुल जनसंख्या (जनगणना)
              </span>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={19} color="#0284c7" />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', margin: '0.35rem 0' }}>
              <span style={{ fontSize: '1.95rem', fontWeight: 800, color: '#0c4a6e', lineHeight: 1.1 }}>
                {toNepaliDigits(stats.totalPopulation ?? 0)}
              </span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0284c7' }}>जना</span>
            </div>
            <div style={{ fontSize: '0.73rem', color: '#0369a1', fontWeight: 600, marginBottom: '0.35rem' }}>
              👨 पुरुष: {toNepaliDigits(stats.malePopulation ?? 0)} · 👩 महिला: {toNepaliDigits(stats.femalePopulation ?? 0)}
            </div>
            <div style={{ fontSize: '0.68rem', color: '#0284c7', background: '#e0f2fe', padding: '2px 8px', borderRadius: '6px', display: 'inline-block', fontWeight: 700 }}>
              लैंगिक अनुपात: {toNepaliDigits(profile?.demographics?.sexRatio || '—')} • जनघनत्व: {toNepaliDigits(profile?.demographics?.density || '—')}/किमि²
            </div>
          </div>

          {/* कुल घरधुरी */}
          <div
            style={{
              background: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%)',
              borderRadius: '16px',
              border: '1.5px solid #bbf7d0',
              padding: '1.2rem',
              boxShadow: '0 4px 16px rgba(22,163,74,0.06)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, #16a34a, #4ade80)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#16a34a', textTransform: 'uppercase' }}>
                कुल घरधुरी (डिजिटल लगत)
              </span>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Building2 size={19} color="#16a34a" />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', margin: '0.35rem 0' }}>
              <span style={{ fontSize: '1.95rem', fontWeight: 800, color: '#14532d', lineHeight: 1.1 }}>
                {toNepaliDigits(stats.totalHouseholds ?? 0)}
              </span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#16a34a' }}>घर</span>
            </div>
            <div style={{ fontSize: '0.73rem', color: '#15803d', fontWeight: 600, marginBottom: '0.35rem' }}>
              📍 GPS लगत: {toNepaliDigits(stats.totalGpsHouses ?? 0)} घर · जोखिम: {toNepaliDigits(stats.highRiskHouses ?? 0)} घर
            </div>
            <div style={{ fontSize: '0.68rem', color: '#16a34a', background: '#dcfce7', padding: '2px 8px', borderRadius: '6px', display: 'inline-block', fontWeight: 700 }}>
              औसत परिवार आकार: {toNepaliDigits(profile?.demographics?.averageFamilySize || '—')} जना
            </div>
          </div>

          {/* साक्षरता दर */}
          <div
            style={{
              background: 'linear-gradient(135deg, #faf5ff 0%, #ffffff 100%)',
              borderRadius: '16px',
              border: '1.5px solid #e9d5ff',
              padding: '1.2rem',
              boxShadow: '0 4px 16px rgba(147,51,234,0.06)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, #9333ea, #c084fc)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#9333ea', textTransform: 'uppercase' }}>
                साक्षरता दर (समग्र)
              </span>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#f3e8ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <GraduationCap size={19} color="#9333ea" />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', margin: '0.35rem 0' }}>
              <span style={{ fontSize: '1.95rem', fontWeight: 800, color: '#581c87', lineHeight: 1.1 }}>
                {toNepaliDigits(stats.literacyRate ?? 0)}
              </span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#9333ea' }}>%</span>
            </div>
            <div style={{ fontSize: '0.73rem', color: '#7e22ce', fontWeight: 600, marginBottom: '0.35rem' }}>
              पुरुष: {toNepaliDigits(stats.maleLiteracyRate ?? 0)}% · महिला: {toNepaliDigits(stats.femaleLiteracyRate ?? 0)}%
            </div>
            <div style={{ fontSize: '0.68rem', color: '#9333ea', background: '#f3e8ff', padding: '2px 8px', borderRadius: '6px', display: 'inline-block', fontWeight: 700 }}>
              शैक्षिक सूचकाङ्क (Live SSoT)
            </div>
          </div>

          {/* आर्थिक सक्रिय जनशक्ति */}
          <div
            style={{
              background: 'linear-gradient(135deg, #eef2ff 0%, #ffffff 100%)',
              borderRadius: '16px',
              border: '1.5px solid #c7d2fe',
              padding: '1.2rem',
              boxShadow: '0 4px 16px rgba(79,70,229,0.06)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, #4f46e5, #818cf8)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#4f46e5', textTransform: 'uppercase' }}>
                आर्थिक सक्रिय जनशक्ति
              </span>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <TrendingUp size={19} color="#4f46e5" />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', margin: '0.35rem 0' }}>
              <span style={{ fontSize: '1.95rem', fontWeight: 800, color: '#312e81', lineHeight: 1.1 }}>
                {toNepaliDigits(stats.economicallyActive ?? 0)}
              </span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#4f46e5' }}>जना</span>
            </div>
            <div style={{ fontSize: '0.73rem', color: '#4338ca', fontWeight: 600, marginBottom: '0.35rem' }}>
              श्रम सहभागिता दर: {toNepaliDigits(stats.participationRate ?? 0)}% (कृषि: {toNepaliDigits(stats.agricultureEmployed ?? 0)} जना)
            </div>
            <div style={{ fontSize: '0.68rem', color: '#4f46e5', background: '#e0e7ff', padding: '2px 8px', borderRadius: '6px', display: 'inline-block', fontWeight: 700 }}>
              वैदेशिक रोजगारी: {toNepaliDigits(stats.abroadPopulation ?? 0)} जना
            </div>
          </div>

          {/* विपद् जोखिम व्यवस्थापन */}
          <div
            style={{
              background: 'linear-gradient(135deg, #fff7ed 0%, #ffffff 100%)',
              borderRadius: '16px',
              border: '1.5px solid #fed7aa',
              padding: '1.2rem',
              boxShadow: '0 4px 16px rgba(234,88,12,0.06)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, #ea580c, #fb923c)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#ea580c', textTransform: 'uppercase' }}>
                विपद् जोखिम व्यवस्थापन
              </span>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#ffedd5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertTriangle size={19} color="#ea580c" />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', margin: '0.35rem 0' }}>
              <span style={{ fontSize: '1.95rem', fontWeight: 800, color: '#7c2d12', lineHeight: 1.1 }}>
                {toNepaliDigits(stats.highRiskSettlements ?? 0)}
              </span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#ea580c' }}>बस्ती उच्च जोखिम</span>
            </div>
            <div style={{ fontSize: '0.73rem', color: '#c2410c', fontWeight: 600, marginBottom: '0.35rem' }}>
              पहिरो तथा नदी कटान क्षेत्र • {toNepaliDigits(stats.totalShelters ?? 0)} सुरक्षित आश्रयस्थल
            </div>
            <div style={{ fontSize: '0.68rem', color: '#c2410c', background: '#ffedd5', padding: '2px 8px', borderRadius: '6px', display: 'inline-block', fontWeight: 700 }}>
              आश्रयस्थल क्षमता: {toNepaliDigits(stats.totalShelterCapacity ?? 0)} जना
            </div>
          </div>

          {/* प्रशासनिक भूगोल */}
          <div
            style={{
              background: 'linear-gradient(135deg, #f0fdfa 0%, #ffffff 100%)',
              borderRadius: '16px',
              border: '1.5px solid #99f6e4',
              padding: '1.2rem',
              boxShadow: '0 4px 16px rgba(13,148,136,0.06)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, #0d9488, #2dd4bf)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0d9488', textTransform: 'uppercase' }}>
                प्रशासनिक भूगोल तथा केन्द्र
              </span>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#ccfbf1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Compass size={19} color="#0d9488" />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', margin: '0.35rem 0' }}>
              <span style={{ fontSize: '1.95rem', fontWeight: 800, color: '#134e4a', lineHeight: 1.1 }}>
                {toNepaliDigits(totalWardsCount)}
              </span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0d9488' }}>वडाहरू</span>
            </div>
            <div style={{ fontSize: '0.73rem', color: '#0f766e', fontWeight: 600, marginBottom: '0.35rem' }}>
              क्षेत्रफल: {toNepaliDigits((profile as any)?.totalAreaSqKm || (profile as any)?.areaSqKm || '—')} वर्ग कि.मि. · केन्द्र: {profile?.headquarters || settings?.headquarters || 'पालिका केन्द्र'}
            </div>
            <div style={{ fontSize: '0.68rem', color: '#0d9488', background: '#ccfbf1', padding: '2px 8px', borderRadius: '6px', display: 'inline-block', fontWeight: 700 }}>
              {profile?.elevationMeters || 'स्थानीय भूगोल तथा प्रशासनिक विवरण'}
            </div>
          </div>
        </div>
      </div>

      {/* ── DIGITAL HOUSEHOLD MATRIX REGISTRY & GOOGLE SHEET / EXCEL IMPORT ── */}
      <div
        id="household-matrix-registry"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          border: '1.5px solid #cbd5e1',
          padding: '1.5rem 1.75rem',
          boxShadow: '0 4px 24px rgba(0,0,0,0.05)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.25rem',
            paddingBottom: '1rem',
            borderBottom: '1.5px solid #f1f5f9',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span style={{ fontSize: '1.5rem' }}>🏡</span>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                डिजिटल घरधुरी म्याट्रिक्स लगत तथा गुगल शिट / एक्सेल आयात
              </h2>
              <span
                style={{
                  backgroundColor: '#ecfdf5',
                  color: '#059669',
                  border: '1px solid #a7f3d0',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  padding: '2px 10px',
                  borderRadius: '6px',
                }}
              >
                {toNepaliDigits(stats.totalHouseholds ?? 0)} घरधुरी प्रमाणित (Live Registry)
              </span>
            </div>
            <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '0.35rem 0 0 0' }}>
              प्रत्येक घरधुरीको आधिकारिक नम्बर, GPS अक्षांश/देशान्तर, परिवार विवरण, घरको प्रकार, जोखिम अवस्था तथा गुगल स्प्रिडशिट / CSV फाइल सिधै आयात गर्ने प्रशासनिक केन्द्र
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <Link
              to="/app/households"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: '#1d4ed8',
                fontWeight: 700,
                fontSize: '0.82rem',
                textDecoration: 'none',
                padding: '0.5rem 1rem',
                background: '#eff6ff',
                borderRadius: '8px',
                border: '1px solid #bfdbfe',
              }}
            >
              <ExternalLink size={14} />
              <span>पूरा स्क्रिनमा हेर्नुहोस् (Full Page View)</span>
            </Link>
          </div>
        </div>

        {/* Embedded Interactive Household Registry Table, Map, and Importer */}
        <React.Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>घरधुरी रजिस्ट्री लोड हुँदैछ...</div>}>
          <LazyHouseholdRegistryTab />
        </React.Suspense>
      </div>

      {/* ── 18 SECTORAL DATA CARDS ────────────────────────────────── */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.25rem',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div>
            <h2
              style={{
                fontSize: '1.35rem',
                fontWeight: 800,
                color: '#0f172a',
                margin: 0,
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
              }}
            >
              {loading ? (
                <Loader2 size={20} color="#2563eb" style={{ animation: 'spin 1s linear infinite' }} />
              ) : (
                <Activity size={20} color="#10b981" />
              )}
              क्षेत्रगत तथ्याङ्क (Live Sectoral Data Overview)
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '0.25rem 0 0 0' }}>
              पालिकाको केन्द्रीय डाटाबेसबाट १८ वटै क्षेत्रका वास्तविक रियल-टाइम संख्याहरू
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: '#ecfdf5',
                color: '#059669',
                padding: '0.35rem 0.85rem',
                borderRadius: '9999px',
                fontSize: '0.78rem',
                fontWeight: 700,
                border: '1px solid #a7f3d0',
              }}
            >
              <CheckCircle2 size={14} color="#10b981" />
              <span>डाटाबेस सिङ्क भएको (Live DB)</span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))',
            gap: '1rem',
          }}
        >
          {sectorCards.map((card) => (
            <StatCard key={card.label} {...card} readOnly={readOnly} />
          ))}
        </div>
      </div>

      {/* ── THEMATIC SECTORS DIRECT ACCESS GRID ───────────────────────────── */}
      <div>
        <div style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            विषयगत शाखाहरू तथा डिजिटल सेवा (Thematic Sectors & Gov SaaS)
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '0.25rem 0 0 0' }}>
            सबै शाखाहरूको अन्तरसम्बन्धित डिजिटल ट्विन प्रणाली, ई-सेवा र नागरिक बडापत्र
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '1.15rem',
          }}
        >
          {thematicSectors.map((sector) => {
            const cardStyle: React.CSSProperties = {
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1.5px solid #e2e8f0',
              padding: '1.2rem',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '1rem',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
            };
            const inner = (
              <>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: sector.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {sector.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.25rem' }}>
                    <strong style={{ fontSize: '0.92rem', color: '#0f172a', display: 'block', marginBottom: '2px' }}>
                      {sector.label}
                    </strong>
                    {(sector as any).badge && (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          backgroundColor: '#eff6ff',
                          color: '#2563eb',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {(sector as any).badge}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4, display: 'block' }}>
                    {sector.desc}
                  </span>
                </div>
              </>
            );
            return (
              <Link
                key={sector.path}
                to={sector.path}
                style={cardStyle}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 10px 24px rgba(0,0,0,0.07)';
                  e.currentTarget.style.borderColor = '#94a3b8';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.02)';
                  e.currentTarget.style.borderColor = '#e2e8f0';
                }}
              >
                {inner}
              </Link>
            );
          })}
        </div>
      </div>
        </div>
  );
};

import React, { useState, useEffect, useMemo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Home,
  FileText,
  AlertTriangle,
  FolderGit2,
  Settings,
  Shield,
  Sprout,
  Compass,
  Layers,
  Inbox,
  MapPin,
  PieChart,
  Bot,
  HeartPulse,
  GraduationCap,
  BookOpen,
  Landmark,
  FileCheck,
  HeartHandshake,
  Database,
  Menu,
  X,
  HelpCircle,
  TrendingUp,
  Globe,
  Camera,
  Scale,
  MonitorPlay,
  Briefcase,
  ClipboardList,
  Building2,
  ChevronDown,
  Pill,
  Store,
  CloudLightning,
  UserCircle,
  Trash2,
  MonitorCheck,
  BookMarked,
  QrCode,
  BarChart3,
  Gavel,
  Calendar,
  Activity,
  ShieldAlert,
  HardHat,
  CalendarRange,
  Droplets,
  Trees,
  Trophy,
  Search,
  ChevronsLeft,
  ChevronsRight,
  Star,
} from 'lucide-react';

// ── Official Nepal Government Sidebar Tokens ─────────────────────────
const S = {
  bg: '#2460B9',
  bgHover: '#19478C',
  bgActive: '#143A73',
  border: 'rgba(255,255,255,0.18)',
  sectionLabel: '#DBEAFE',
  text: '#F8FAFC',
  textActive: '#ffffff',
  accent: '#143A73',
  accentLight: 'rgba(20,58,115,0.45)',
  shadow: '4px 0 24px rgba(25,71,140,0.22)',
};

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  badge?: string;
  badgeColor?: string;
  roles?: string[];
  featureId?: string;
  comingSoon?: boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export const adminNavSections: NavSection[] = [
  {
    title: 'दैनिक मुख्य कार्य',
    items: [
      {
        label: 'मुख्य ड्यासबोर्ड',
        path: '/app',
        icon: <LayoutDashboard size={16} style={{ color: '#f59e0b' }} />,
        badge: 'मुख्य',
        badgeColor: '#f59e0b',
        featureId: 'f_dashboard',
      },
      {
        label: 'ई-अफिस (टिप्पणी)',
        path: '/app/e-office',
        icon: <Inbox size={16} style={{ color: '#a855f7' }} />,
        badge: 'टिप्पणी',
        badgeColor: '#a855f7',
        featureId: 'f_eoffice',
      },
      {
        label: 'दर्ता तथा चलानी',
        path: '/app/darta-chalani',
        icon: <FileText size={16} style={{ color: '#10b981' }} />,
        badge: 'अभिलेख',
        badgeColor: '#10b981',
        featureId: 'f_darta',
      },
      {
        label: 'परिपत्र र चिठ्ठीपत्र',
        path: '/app/circulars',
        icon: <Inbox size={16} style={{ color: '#38bdf8' }} />,
        badge: 'वडा/स्वास्थ्य',
        badgeColor: '#0284c7',
        featureId: 'f_darta',
      },
      {
        label: 'नागरिक ३६० (MDM)',
        path: '/app/citizen-360',
        icon: <UserCircle size={16} style={{ color: '#38bdf8' }} />,
        badge: '३६०',
        badgeColor: '#0284c7',
        featureId: 'f_master',
      },
      {
        label: 'कर र राजस्व (e-Tax)',
        path: '/app/revenue',
        icon: <TrendingUp size={16} style={{ color: '#f59e0b' }} />,
        badge: 'e-Tax',
        badgeColor: '#f59e0b',
        featureId: 'f_revenue',
        roles: ['super_admin', 'admin', 'revenue_officer', 'cao', 'accountant'],
      },
      {
        label: 'वार्षिक योजना',
        path: '/app/projects',
        icon: <FolderGit2 size={16} />,
        featureId: 'f_planning',
      },
      {
        label: 'एआई सहायक',
        path: '/app/ai-portal',
        icon: <Bot size={16} style={{ color: '#ec4899' }} />,
        badge: 'AI',
        badgeColor: '#ec4899',
        featureId: 'f_ai',
      },
    ],
  },
  {
    title: 'प्रशासन र नागरिक सेवा',
    items: [
      {
        label: 'कर्मचारी (HRMS)',
        path: '/app/employees',
        icon: <Users size={16} />,
        featureId: 'f_hrms',
        roles: ['super_admin', 'admin', 'cao', 'it_admin'],
      },
      {
        label: 'कार्यभार (Tasks)',
        path: '/app/tasks',
        icon: <ClipboardList size={16} />,
        featureId: 'f_hrms',
        roles: ['super_admin', 'admin', 'cao', 'it_admin'],
      },
      {
        label: 'डिजिटल ई-सिफारिस (४०+)',
        path: '/app/citizen-services',
        icon: <FileCheck size={16} style={{ color: '#10b981' }} />,
        badge: 'ई-सेवा',
        badgeColor: '#10b981',
        featureId: 'f_digital_sifaris',
      },
      {
        label: 'नागरिक पोर्टल',
        path: '/app/citizen-portal',
        icon: <Users size={16} />,
        featureId: 'f_portal',
      },
      {
        label: 'नागरिक बडापत्र',
        path: '/app/badapatra',
        icon: <FileText size={16} />,
        featureId: 'f_charter',
      },
      {
        label: 'गुनासो व्यवस्थापन',
        path: '/app/complaints',
        icon: <AlertTriangle size={16} />,
        featureId: 'f_grievance',
      },
      {
        label: 'व्यवसाय दर्ता',
        path: '/app/businesses',
        icon: <Briefcase size={16} style={{ color: '#10b981' }} />,
        badge: 'दर्ता',
        badgeColor: '#10b981',
        featureId: 'f_business',
      },
      {
        label: 'अनलाइन दरखास्त',
        path: '/app/recruitment',
        icon: <FileCheck size={16} style={{ color: '#f59e0b' }} />,
        badge: 'खुला',
        badgeColor: '#d97706',
        featureId: 'f_recruitment',
        roles: ['super_admin', 'admin', 'cao', 'it_admin', 'revenue_officer', 'education_officer'],
      },
      {
        label: 'खुला नागरिक तालिम',
        path: '/app/open-training',
        icon: <GraduationCap size={16} style={{ color: '#10b981' }} />,
        badge: 'तालिम/QR',
        badgeColor: '#059669',
        featureId: 'f_open_training',
        roles: ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer', 'education_officer', 'health_officer', 'agriculture_officer', 'disaster_officer', 'tourism_officer'],
      },
      {
        label: 'सूचना, समाचार र गतिविधि',
        path: '/app/notices-news',
        icon: <BookOpen size={16} style={{ color: '#0284c7' }} />,
        badge: 'CMS',
        badgeColor: '#0284c7',
        roles: ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer', 'education_officer', 'health_officer', 'agriculture_officer', 'disaster_officer', 'tourism_officer'],
      },
      {
        label: 'QR प्रमाणपत्र जाँच',
        path: '/app/verify-certificate',
        icon: <QrCode size={16} />,
        featureId: 'f_digital_sifaris',
      },
      {
        label: 'बैठक र निर्णय',
        path: '/app/meetings',
        icon: <Gavel size={16} />,
        roles: ['super_admin', 'admin', 'cao'],
      },
      {
        label: 'न्यायिक समिति',
        path: '/app/judicial',
        icon: <Scale size={16} />,
        featureId: 'f_judicial',
        roles: ['super_admin', 'admin', 'cao', 'it_admin'],
      },
    ],
  },
  {
    title: 'योजना, बजेट र पूर्वाधार',
    items: [
      {
        label: 'बजेट र वित्तीय',
        path: '/app/budget-tracker',
        icon: <BarChart3 size={16} />,
        featureId: 'f_planning',
      },
      {
        label: 'वार्षिक कार्ययोजना',
        path: '/app/action-plans',
        icon: <ClipboardList size={16} style={{ color: '#0ea5e9' }} />,
        badge: 'RedBook',
        badgeColor: '#0284c7',
        featureId: 'f_planning',
        roles: ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer', 'revenue_officer', 'engineer', 'accountant', 'education_officer', 'health_officer', 'agriculture_officer', 'disaster_officer', 'tourism_officer'],
      },
      {
        label: 'वार्षिक खरिद योजना',
        path: '/app/procurement-plan',
        icon: <CalendarRange size={16} style={{ color: '#8b5cf6' }} />,
        badge: 'योजना',
        badgeColor: '#7c3aed',
        featureId: 'f_procurement',
        roles: ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer', 'engineer', 'accountant'],
      },
      {
        label: 'मासिक / त्रैमासिक प्रगति',
        path: '/app/branch-progress',
        icon: <TrendingUp size={16} style={{ color: '#10b981' }} />,
        badge: '७-दिने SLA',
        badgeColor: '#059669',
        featureId: 'f_progress',
        roles: ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer', 'revenue_officer', 'engineer', 'accountant', 'education_officer', 'health_officer', 'agriculture_officer', 'disaster_officer', 'tourism_officer'],
      },
      {
        label: 'ई-बोलपत्र (खरिद)',
        path: '/app/procurement',
        icon: <FileText size={16} />,
        featureId: 'f_procurement',
        roles: ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer', 'accountant', 'engineer'],
      },
      {
        label: 'सार्वजनिक ई-खरिद र रोस्टर',
        path: '/app/open-procurement',
        icon: <Briefcase size={16} style={{ color: '#0ea5e9' }} />,
        badge: 'खरिद/ToR',
        badgeColor: '#0284c7',
        featureId: 'f_procurement',
        roles: ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer', 'accountant', 'engineer'],
      },
      {
        label: 'घर-नक्सा (e-BPS)',
        path: '/app/ebps-admin',
        icon: <Layers size={16} style={{ color: '#06b6d4' }} />,
        badge: 'e-BPS',
        badgeColor: '#06b6d4',
        featureId: 'f_ebps',
        roles: ['super_admin', 'admin', 'cao', 'engineer'],
      },
      {
        label: 'इन्जिनियर रोस्टर',
        path: '/app/engineers',
        icon: <HardHat size={16} style={{ color: '#f59e0b' }} />,
        badge: 'NEC',
        badgeColor: '#f59e0b',
        featureId: 'f_ebps',
        roles: ['super_admin', 'admin', 'cao', 'engineer', 'planning_officer'],
      },
      {
        label: 'GIS नक्सा ट्विन',
        path: '/app/gis-map',
        icon: <Layers size={16} />,
        featureId: 'f_gis',
      },
      {
        label: 'भू-उपयोग नक्सा',
        path: '/app/land-classification',
        icon: <Compass size={16} style={{ color: '#10b981' }} />,
        badge: 'Land Use',
        badgeColor: '#10b981',
        featureId: 'f_gis',
      },
      {
        label: 'सडक सञ्जाल (MTMP)',
        path: '/app/roads',
        icon: <Compass size={16} style={{ color: '#0f766e' }} />,
        badge: 'MTMP',
        badgeColor: '#0f766e',
        featureId: 'f_gis',
      },
      {
        label: 'खानेपानी (WASH)',
        path: '/app/wash',
        icon: <Droplets size={16} style={{ color: '#0284c7' }} />,
        badge: 'WASH',
        badgeColor: '#0284c7',
        featureId: 'f_gis',
      },
      {
        label: 'फोहोर व्यवस्थापन',
        path: '/app/waste-management',
        icon: <Trash2 size={16} />,
        featureId: 'f_gis',
      },
      {
        label: 'जिन्सी र सम्पत्ति',
        path: '/app/assets',
        icon: <Database size={16} />,
        featureId: 'f_assets',
        roles: ['super_admin', 'admin', 'accountant', 'cao', 'it_admin'],
      },
    ],
  },
  {
    title: 'तथ्याङ्क र प्रोफाइल',
    items: [
      {
        label: 'घरधुरी म्याट्रिक्स लगत',
        path: '/app/demographics/households',
        icon: <Home size={16} />,
        featureId: 'f_master',
      },
      {
        label: 'तथ्याङ्क तथा सर्भे विश्लेषण',
        path: '/app/demographics/analytics',
        icon: <PieChart size={16} />,
        featureId: 'f_master',
      },
      {
        label: 'डिजिटल घरधुरी सर्भे (Kobo)',
        path: '/app/demographics/survey',
        icon: <ClipboardList size={16} />,
        featureId: 'f_master',
      },
      {
        label: 'विस्तृत सर्भे डाटा (Raw)',
        path: '/app/demographics/raw-data',
        icon: <Layers size={16} />,
        featureId: 'f_master',
      },
      {
        label: 'पालिका प्रोफाइल',
        path: '/app/profile',
        icon: <Building2 size={16} />,
        featureId: 'f_executive',
      },
      {
        label: 'प्रगति प्रतिवेदन',
        path: '/app/progress-reports',
        icon: <TrendingUp size={16} />,
        featureId: 'f_progress',
      },
      {
        label: 'एक-पृष्ठ समग्र प्रतिवेदन',
        path: '/public-report',
        icon: <FileText size={16} />,
        featureId: 'f_progress',
      },
      {
        label: 'खुला तथ्याङ्क',
        path: '/app/open-data',
        icon: <Database size={16} />,
        featureId: 'f_master',
      },
      {
        label: 'जनप्रतिनिधि विवरण',
        path: '/app/representatives',
        icon: <Users size={16} />,
        featureId: 'f_master',
      },
      {
        label: 'कार्यक्रम क्यालेन्डर',
        path: '/app/event-calendar',
        icon: <Calendar size={16} />,
        featureId: 'f_dashboard',
      },
    ],
  },
  {
    title: 'सामाजिक र विषयगत शाखा',
    items: [
      {
        label: 'घटना दर्ता / SSIS',
        path: '/app/vital-events',
        icon: <HeartHandshake size={16} />,
        featureId: 'f_vital',
      },
      {
        label: 'रोजगार सेवा केन्द्र',
        path: '/app/employment',
        icon: <Briefcase size={16} />,
        featureId: 'f_employment',
        roles: ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer'],
      },
      {
        label: 'स्वास्थ्य (HMIS)',
        path: '/app/health',
        icon: <HeartPulse size={16} />,
        featureId: 'f_health',
      },
      {
        label: 'शिक्षा (IEMIS)',
        path: '/app/education',
        icon: <GraduationCap size={16} />,
        featureId: 'f_education',
      },
      {
        label: 'कृषि तथा पशुपन्छी',
        path: '/app/agriculture',
        icon: <Sprout size={16} />,
        featureId: 'f_agriculture',
      },
      {
        label: 'कृषक र अनुदान',
        path: '/app/farmer-profile',
        icon: <UserCircle size={16} />,
        featureId: 'f_agriculture',
      },
      {
        label: 'भेटेरिनरी सेवा',
        path: '/app/vet-medicine',
        icon: <Pill size={16} />,
        featureId: 'f_agriculture',
      },
      {
        label: 'सहकारी (COPOMIS)',
        path: '/app/cooperatives',
        icon: <Landmark size={16} />,
        featureId: 'f_revenue',
      },
      {
        label: 'विपद् व्यवस्थापन',
        path: '/app/disaster',
        icon: <AlertTriangle size={16} />,
        featureId: 'f_disaster',
      },
      {
        label: 'सामाजिक समावेशीकरण',
        path: '/app/social-inclusion',
        icon: <HeartHandshake size={16} />,
        featureId: 'f_vital',
      },
      {
        label: 'वातावरण र खानी',
        path: '/app/environment',
        icon: <Trees size={16} style={{ color: '#16a34a' }} />,
        badge: 'IEE/वन',
        badgeColor: '#16a34a',
        featureId: 'f_agriculture',
      },
      {
        label: 'बजार अनुगमन',
        path: '/app/market-inspection',
        icon: <Store size={16} style={{ color: '#b45309' }} />,
        badge: 'अनुगमन',
        badgeColor: '#b45309',
        featureId: 'f_business',
      },
      {
        label: 'बालमैत्री र खेलकुद',
        path: '/app/cflg-sports',
        icon: <Trophy size={16} style={{ color: '#7c3aed' }} />,
        badge: 'CFLG',
        badgeColor: '#7c3aed',
        featureId: 'f_vital',
      },
      {
        label: 'पर्यटन र सम्पदा',
        path: '/app/tourism',
        icon: <Compass size={16} />,
        featureId: 'f_tourism',
      },
      {
        label: 'संघ-संस्था (NGO)',
        path: '/app/organizations',
        icon: <Building2 size={16} />,
        featureId: 'f_master',
      },
    ],
  },
  {
    title: 'अभिलेख, सुरक्षा र प्रणाली',
    items: [
      {
        label: 'सामाजिक परीक्षण',
        path: '/app/social-audit',
        icon: <Gavel size={16} style={{ color: '#38bdf8' }} />,
        badge: 'Audit',
        badgeColor: '#0284c7',
        featureId: 'f_social_audit',
        roles: ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer'],
      },
      {
        label: 'सूचना प्रविधि (IT)',
        path: '/app/it-branch',
        icon: <MonitorCheck size={16} />,
        roles: ['super_admin', 'admin', 'it_admin'],
      },
      {
        label: 'कानुन संगालो',
        path: '/app/legal-repository',
        icon: <BookMarked size={16} />,
        featureId: 'f_eoffice',
      },
      {
        label: 'डिजिटल पुस्तकालय',
        path: '/app/library',
        icon: <BookOpen size={16} />,
        featureId: 'f_library',
      },
      {
        label: 'सांस्कृतिक संग्रहालय',
        path: '/app/museum',
        icon: <Landmark size={16} />,
        featureId: 'f_museum',
      },
      {
        label: 'भूमिका र अधिकार',
        path: '/app/admin',
        icon: <Shield size={16} style={{ color: '#3b82f6' }} />,
        badge: 'RBAC',
        badgeColor: '#3b82f6',
        roles: ['super_admin', 'admin', 'it_admin'],
      },
      {
        label: 'अडिट र सुरक्षा लग',
        path: '/app/audit-logs',
        icon: <Activity size={16} style={{ color: '#38bdf8' }} />,
        badge: 'Security',
        badgeColor: '#38bdf8',
        roles: ['super_admin', 'admin', 'cao', 'it_admin'],
      },
      {
        label: 'मेरो प्रोफाइल र पासवर्ड',
        path: '/app/my-profile',
        icon: <UserCircle size={16} />,
      },
      {
        label: 'पालिका सेटिङ',
        path: '/app/palika-settings',
        icon: <Settings size={16} />,
        roles: ['super_admin', 'admin', 'it_admin'],
      },
      {
        label: 'ऐन २०७४ कम्प्लायन्स',
        path: '/app/lgoa-compliance',
        icon: <Scale size={16} style={{ color: '#f59e0b' }} />,
        badge: 'LGOA 2074',
        badgeColor: '#d97706',
        roles: ['super_admin', 'admin', 'cao', 'planning_officer', 'ward_user'],
      },
      {
        label: 'सरकारी प्रणाली Sync',
        path: '/app/gon-sync',
        icon: <Database size={16} style={{ color: '#10b981' }} />,
        badge: 'GoN Hub',
        badgeColor: '#059669',
        roles: ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer'],
      },
      {
        label: 'मद्दत पुस्तिका',
        path: '/app/faq-help',
        icon: <HelpCircle size={16} />,
      },
      {
        label: 'सुपर एडमिन',
        path: '/super-admin',
        icon: <Shield size={16} style={{ color: '#ef4444' }} />,
        badge: 'Super',
        badgeColor: '#ef4444',
        roles: ['super_admin', 'it_admin'],
      },
    ],
  },
];

export const publicNavSections: NavSection[] = [
  {
    title: 'मुख्य सूचना तथा कमान्ड (Overview & Profile)',
    items: [
      {
        label: 'एकीकृत कमान्ड ड्यासबोर्ड',
        path: '/',
        icon: <LayoutDashboard size={16} style={{ color: '#f59e0b' }} />,
        badge: 'Unified BI',
        badgeColor: '#f59e0b',
      },
      {
        label: 'पालिका डिजिटल प्रोफाइल',
        path: '/profile',
        icon: <Building2 size={16} />,
      },
      {
        label: 'जनप्रतिनिधि विवरण',
        path: '/representatives',
        icon: <Users size={16} />,
      },
      {
        label: 'बैठक तथा कार्यपालिका निर्णय',
        path: '/meetings',
        icon: <Gavel size={16} />,
      },
      {
        label: 'प्रगति तथा अनुगमन प्रतिवेदन',
        path: '/progress-reports',
        icon: <TrendingUp size={16} />,
      },
      {
        label: 'कार्यक्रम क्यालेन्डर',
        path: '/event-calendar',
        icon: <Calendar size={16} />,
      },
      {
        label: 'नागरिक चौतारी तथा संवाद',
        path: '/civic-feed',
        icon: <Activity size={16} />,
      },
      {
        label: 'सार्वजनिक नागरिक लगत',
        path: '/verified-citizens',
        icon: <Users size={16} />,
      },
      {
        label: 'एआई पालिका सहायक',
        path: '/ai-assistant',
        icon: <Bot size={16} style={{ color: '#ec4899' }} />,
        badge: 'AI Copilot',
        badgeColor: '#ec4899',
      },
      {
        label: 'सुशासन तथा सामाजिक परीक्षण',
        path: '/social-audit',
        icon: <Gavel size={16} style={{ color: '#38bdf8' }} />,
        badge: 'Social Audit',
        badgeColor: '#0284c7',
      },
    ],
  },
  {
    title: 'नागरिक सेवा तथा डिजिटल सिफारिस (Citizen 360 & Sifaris)',
    items: [
      {
        label: 'अनलाइन डिजिटल सिफारिस (४०+)',
        path: '/citizen-services',
        icon: <FileCheck size={16} style={{ color: '#22c55e' }} />,
        badge: '४०+ सिफारिस',
        badgeColor: '#22c55e',
      },
      {
        label: 'नागरिक पोर्टल (Google / छोटकरी दर्ता)',
        path: '/citizen-portal',
        icon: <Users size={16} />,
      },
      {
        label: 'डिजिटल नागरिक बडापत्र',
        path: '/badapatra',
        icon: <FileText size={16} />,
      },
      {
        label: 'प्रमाणपत्र प्रमाणीकरण (QR)',
        path: '/verify-certificate',
        icon: <QrCode size={16} />,
      },
      {
        label: 'नागरिक गुनासो व्यवस्थापन',
        path: '/complaints',
        icon: <AlertTriangle size={16} />,
      },
      {
        label: 'व्यवसाय दर्ता तथा इजाजत',
        path: '/businesses',
        icon: <Briefcase size={16} />,
      },
      {
        label: 'अनलाइन दरखास्त (e-Recruit)',
        path: '/recruitment',
        icon: <FileCheck size={16} style={{ color: '#f59e0b' }} />,
        badge: 'दरखास्त खुला',
        badgeColor: '#d97706',
      },
      {
        label: 'खुला नागरिक तालिम पोर्टल',
        path: '/open-training',
        icon: <GraduationCap size={16} style={{ color: '#10b981' }} />,
        badge: 'तालिम',
        badgeColor: '#059669',
      },
      {
        label: 'सूचना, समाचार र गतिविधि',
        path: '/notices',
        icon: <BookOpen size={16} style={{ color: '#0284c7' }} />,
        badge: 'ताजा',
        badgeColor: '#0284c7',
      },
    ],
  },
  {
    title: 'योजना, बजेट तथा वित्तीय पारदर्शिता (Planning & Budget)',
    items: [
      {
        label: 'सम्पूर्ण आयोजना जीवनचक्र ३६०',
        path: '/projects',
        icon: <FolderGit2 size={16} style={{ color: '#f97316' }} />,
        badge: 'PPIS/360',
        badgeColor: '#f97316',
      },
      {
        label: 'बजेट तथा वित्तीय पारदर्शिता',
        path: '/budget-tracker',
        icon: <BarChart3 size={16} />,
      },
      {
        label: 'ई-बोलपत्र तथा सार्वजनिक खरिद',
        path: '/procurement',
        icon: <FileText size={16} />,
      },
      {
        label: 'सार्वजनिक ई-खरिद र परामर्श पोर्टल',
        path: '/open-procurement',
        icon: <Briefcase size={16} style={{ color: '#0ea5e9' }} />,
        badge: 'रोस्टर/ToR',
        badgeColor: '#0284c7',
      },
    ],
  },
  {
    title: 'भौतिक पूर्वाधार, नक्सा तथा ट्विन (Infrastructure & Twin)',
    items: [
      {
        label: 'अनलाइन नक्सा पास प्रणाली (e-BPS)',
        path: '/building-permit',
        icon: <Layers size={16} style={{ color: '#6366f1' }} />,
        badge: 'BIM/EBPS',
        badgeColor: '#6366f1',
      },
      {
        label: '३डी/जीआईएस डिजिटल ट्विन',
        path: '/gis-map',
        icon: <Layers size={16} style={{ color: '#06b6d4' }} />,
        badge: '3D Twin',
        badgeColor: '#06b6d4',
      },
      {
        label: 'जग्गा वर्गीकरण तथा भू-उपयोग नक्सा',
        path: '/land-classification',
        icon: <Compass size={16} style={{ color: '#10b981' }} />,
        badge: 'Land Use Twin',
        badgeColor: '#10b981',
      },
      {
        label: 'फोहोरमैला व्यवस्थापन ट्विन',
        path: '/waste-management',
        icon: <Trash2 size={16} />,
      },
      {
        label: 'खानेपानी तथा स्वच्छता (WASH Twin)',
        path: '/wash',
        icon: <Droplets size={16} style={{ color: '#0284c7' }} />,
        badge: 'WASH Twin',
        badgeColor: '#0284c7',
      },
      {
        label: 'सडक सञ्जाल तथा यातायात (Roads & MTMP)',
        path: '/roads',
        icon: <Compass size={16} style={{ color: '#0f766e' }} />,
        badge: 'MTMP',
        badgeColor: '#0f766e',
      },
    ],
  },
  {
    title: 'आर्थिक प्रशासन तथा राजस्व (Revenue & Cooperatives)',
    items: [
      {
        label: 'स्थानीय कर तथा राजस्व (e-Tax)',
        path: '/revenue',
        icon: <TrendingUp size={16} style={{ color: '#14b8a6' }} />,
        badge: 'e-Tax',
        badgeColor: '#14b8a6',
      },
      {
        label: 'सहकारी नियमन (COPOMIS)',
        path: '/cooperatives',
        icon: <Landmark size={16} />,
      },
    ],
  },
  {
    title: 'सामाजिक विकास तथा सेवा क्षेत्र (Social & Sectoral)',
    items: [
      {
        label: 'रोजगार सेवा केन्द्र (ESC)',
        path: '/employment',
        icon: <Briefcase size={16} />,
      },
      {
        label: 'स्वास्थ्य सेवा व्यवस्थापन (HMIS)',
        path: '/health',
        icon: <HeartPulse size={16} />,
      },
      {
        label: 'शिक्षा तथा विद्यालय व्यवस्थापन (IEMIS)',
        path: '/education',
        icon: <GraduationCap size={16} />,
      },
      {
        label: 'कृषि तथा पशुपन्छी व्यवस्थापन',
        path: '/agriculture',
        icon: <Sprout size={16} />,
      },
      {
        label: 'भेटेरिनरी तथा औषधि व्यवस्थापन',
        path: '/vet-medicine',
        icon: <Pill size={16} />,
      },
      {
        label: 'विपद् जोखिम व्यवस्थापन',
        path: '/disaster',
        icon: <AlertTriangle size={16} />,
      },
      {
        label: 'पर्यटन तथा सम्पदा डिजिटल ट्विन',
        path: '/tourism',
        icon: <Compass size={16} />,
      },
      {
        label: 'डिजिटल पुस्तकालय',
        path: '/library',
        icon: <BookOpen size={16} />,
      },
      {
        label: 'सांस्कृतिक सङ्ग्रहालय',
        path: '/museum',
        icon: <Landmark size={16} />,
      },
      {
        label: 'कानुन तथा ऐन संगालो',
        path: '/legal-repository',
        icon: <BookMarked size={16} />,
      },
      {
        label: 'वातावरण तथा नदीजन्य खानी नियमन',
        path: '/environment',
        icon: <Trees size={16} style={{ color: '#16a34a' }} />,
        badge: 'IEE/वन',
        badgeColor: '#16a34a',
      },
      {
        label: 'बजार अनुगमन तथा उपभोक्ता हित',
        path: '/market-inspection',
        icon: <Store size={16} style={{ color: '#b45309' }} />,
        badge: 'अनुगमन',
        badgeColor: '#b45309',
      },
      {
        label: 'बालमैत्री स्थानीय शासन (CFLG) र खेलकुद',
        path: '/cflg-sports',
        icon: <Trophy size={16} style={{ color: '#7c3aed' }} />,
        badge: 'CFLG',
        badgeColor: '#7c3aed',
      },
      {
        label: 'संघ-संस्थाहरू (NGO/CBO)',
        path: '/organizations',
        icon: <Building2 size={16} />,
      },
    ],
  },
  {
    title: 'खुला तथ्याङ्क तथा नागरिक सहायता (Open Data & Support)',
    items: [
      {
        label: 'खुला तथ्याङ्क (Open Data)',
        path: '/open-data',
        icon: <Database size={16} />,
      },
      {
        label: 'डिजिटल घर नम्बर जाँच (QR)',
        path: '/verify-house',
        icon: <QrCode size={16} />,
      },
      {
        label: 'जनसांख्यिकी तथा सर्भे विश्लेषण',
        path: '/demographics/analytics',
        icon: <PieChart size={16} />,
      },
      {
        label: 'मद्दत तथा प्रयोगकर्ता पुस्तिका',
        path: '/faq-help',
        icon: <HelpCircle size={16} />,
      },
    ],
  },
];


import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { usersApi, type Role as ApiRole } from '../../api/users';

const MAX_PINNED_ITEMS = 10;

const NEPALI_NUM = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNepaliNum = (n: number): string => String(n).replace(/\d/g, (d) => NEPALI_NUM[Number(d)]);

const ROLE_DEFAULT_PINS: Record<string, string[]> = {
  super_admin: ['/app/e-office', '/app/darta-chalani', '/app/employees', '/app/badapatra', '/app/recruitment', '/app/action-plans'],
  admin: ['/app/e-office', '/app/darta-chalani', '/app/employees', '/app/badapatra', '/app/recruitment', '/app/action-plans'],
  cao: ['/app/e-office', '/app/darta-chalani', '/app/employees', '/app/branch-progress', '/app/action-plans', '/app/recruitment'],
  it_admin: ['/app/it-branch', '/app/admin', '/app/e-office', '/app/darta-chalani', '/app/audit-logs'],
  education_officer: ['/app/education', '/app/recruitment', '/app/open-training', '/app/library', '/app/e-office', '/app/branch-progress'],
  health_officer: ['/app/health', '/app/e-office', '/app/darta-chalani', '/app/branch-progress'],
  medical_officer: ['/app/health', '/app'],
  lab_technician: ['/app/health', '/app'],
  pharmacist: ['/app/health', '/app'],
  agriculture_officer: ['/app/agriculture', '/app/farmer-profile', '/app/vet-medicine', '/app/e-office', '/app/branch-progress'],
  planning_officer: ['/app/action-plans', '/app/projects', '/app/procurement', '/app/branch-progress', '/app/e-office'],
  revenue_officer: ['/app/revenue', '/app/businesses', '/app/cooperatives', '/app/e-office', '/app/darta-chalani'],
  accountant: ['/app/revenue', '/app/assets', '/app/procurement', '/app/action-plans', '/app/e-office'],
  engineer: ['/app/ebps-admin', '/app/engineers', '/app/gis-map', '/app/roads', '/app/projects', '/app/e-office'],
  disaster_officer: ['/app/disaster', '/app/gis-map', '/app/e-office', '/app/darta-chalani'],
  tourism_officer: ['/app/tourism', '/app/museum', '/app/e-office', '/app/darta-chalani'],
  ward_user: ['/app/citizen-services', '/app/vital-events', '/app/darta-chalani', '/app/badapatra', '/app/businesses', '/app/complaints'],
  data_entry: ['/app/demographics/households', '/app/demographics/analytics', '/app/darta-chalani'],
};

interface SidebarProps {
  isPublic?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ isPublic = false }) => {
  const location = useLocation();
  const { user } = useAuth();
  const { settings, tenantId } = useTenant();
  const palikaName = settings?.palika_name || 'डिजिटल ट्विन';

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [pinLimitMsg, setPinLimitMsg] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('p5_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const pinStorageKey = useMemo(() => {
    if (isPublic) return 'p5_sidebar_pinned_v3_public';
    const uid = user?.id || user?.email || 'guest';
    return `p5_sidebar_pinned_v3_${uid}`;
  }, [isPublic, user?.id, user?.email]);

  const getDefaultPinsForUser = (role?: string): string[] => {
    if (isPublic) return [];
    const r = (role || '').toLowerCase();
    return ROLE_DEFAULT_PINS[r] ? [...ROLE_DEFAULT_PINS[r]] : [];
  };

  const [pinnedPaths, setPinnedPaths] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(pinStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(0, MAX_PINNED_ITEMS);
      }
    } catch {}
    return getDefaultPinsForUser(user?.role);
  });

  // Sync per-user pinned menus when switching logged-in account & load from DB User.preferences
  useEffect(() => {
    let active = true;
    try {
      const saved = localStorage.getItem(pinStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setPinnedPaths(parsed.slice(0, MAX_PINNED_ITEMS));
        }
      } else {
        setPinnedPaths(getDefaultPinsForUser(user?.role));
      }
    } catch {
      setPinnedPaths(getDefaultPinsForUser(user?.role));
    }

    if (!isPublic && user?.id) {
      api
        .get('/auth/preferences/pins')
        .then((res: any) => {
          if (!active) return;
          const serverPins = res?.pinnedPaths ?? res?.data?.pinnedPaths;
          if (Array.isArray(serverPins)) {
            const clean = serverPins.slice(0, MAX_PINNED_ITEMS);
            setPinnedPaths(clean);
            try {
              localStorage.setItem(pinStorageKey, JSON.stringify(clean));
            } catch {}
          }
        })
        .catch(() => {
          // Fallback silently to per-user localStorage / branch defaults
        });
    }

    return () => {
      active = false;
    };
  }, [pinStorageKey, isPublic, user?.id, user?.role]);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('p5_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Load dynamic RBAC roles & permissions (from API & synced with localStorage)
  const { data: dbRoles = [] } = useQuery<ApiRole[]>({
    queryKey: ['roles'],
    queryFn: async () => {
      try {
        const roles = await usersApi.getRoles();
        if (Array.isArray(roles) && roles.length > 0) {
          try {
            localStorage.setItem('p5_role_permissions', JSON.stringify(roles));
          } catch {}
          return roles;
        }
      } catch (err) {
        console.warn('Failed to fetch roles from API, reading cache:', err);
      }
      try {
        const cached = localStorage.getItem('p5_role_permissions');
        if (cached) return JSON.parse(cached);
      } catch {}
      return [];
    },
    enabled: !isPublic && !!user,
    staleTime: 30 * 1000,
  });

  const tenantBadge = useMemo(() => {
    const sub = (tenantId || '').toLowerCase();
    const name = (palikaName || '').toLowerCase();
    if (sub.includes('ramechhap') || name.includes('रामेछाप')) return 'RM';
    if (sub.includes('gaushala') || name.includes('गौशाला')) return 'GM';
    if (sub.includes('khada') || sub.includes('khanda') || name.includes('खाँडादेवी')) return 'KD';
    if (sub.includes('benighat') || name.includes('बेनिघाट')) return 'BR';
    if (sub.includes('helambu') || name.includes('हेलम्बु')) return 'HM';
    if (sub.includes('melamchi') || name.includes('मेलम्ची')) return 'MM';
    if (sub.includes('indrawati') || name.includes('इन्द्रावती')) return 'IW';
    if (sub.includes('galchhi') || name.includes('गल्छी')) return 'GL';
    if (!sub || sub.includes('panchpokhari')) return 'P5';
    return sub.replace(/[^a-z0-9]/g, '').slice(0, 2).toUpperCase() || 'LG';
  }, [tenantId, palikaName]);

  const currentSections = useMemo(() => {
    if (isPublic) return publicNavSections;
    const userRole = user?.role || 'admin';
    const isSuper = userRole === 'super_admin' || userRole === 'it_admin' || userRole === 'admin';

    // Find permissions for current role from dbRoles or cached matrix
    let rolePermissions: string[] | null = null;
    if (!isSuper) {
      const activeRoleObj = dbRoles.find((r) => r.name === userRole);
      if (activeRoleObj && Array.isArray(activeRoleObj.permissions)) {
        rolePermissions = activeRoleObj.permissions;
      } else {
        try {
          const cached = localStorage.getItem('p5_role_permissions');
          if (cached) {
            const list = JSON.parse(cached);
            const found = list.find((r: any) => r.name === userRole);
            if (found && Array.isArray(found.permissions)) {
              rolePermissions = found.permissions;
            }
          }
        } catch {}
      }
    }

    return adminNavSections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          // Super admin and Palika Admin can see all modules
          if (isSuper) {
            if (item.roles && !item.roles.includes(userRole)) {
              if (item.roles.includes('super_admin') && !item.roles.includes('admin') && userRole !== 'super_admin') {
                return false;
              }
            }
            return true;
          }

          // If linked to an RBAC Matrix feature: the Matrix IS the single source of truth!
          // Branch roles see only their assigned branch features + any specific feature ticked in Admin Console.
          if (item.featureId) {
            return Boolean(rolePermissions && rolePermissions.includes(item.featureId));
          }

          // System-only items without featureId (Admin Console, IT Branch, Audit Logs, Super Admin)
          if (item.roles && item.roles.length > 0) {
            if (!item.roles.includes(userRole)) return false;
          }

          return true;
        }),
      }))
      .filter((section) => section.items.length > 0);
  }, [isPublic, user?.role, dbRoles]);

  // Track expanded state for sections (first priority section + active route open by default)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    currentSections.forEach((sec, idx) => {
      const hasActive = sec.items.some((item) =>
        item.path === '/' || item.path === '/app'
          ? location.pathname === item.path
          : location.pathname.startsWith(item.path)
      );
      initial[sec.title] = idx === 0 || hasActive;
    });
    return initial;
  });

  const allPinnedItems = useMemo(() => {
    const allItems = currentSections.flatMap((s) => s.items);
    const seen = new Set<string>();
    return pinnedPaths
      .map((p) => allItems.find((i) => i.path === p))
      .filter((x): x is NavItem => {
        if (!x || seen.has(x.path)) return false;
        seen.add(x.path);
        return true;
      })
      .slice(0, MAX_PINNED_ITEMS);
  }, [currentSections, pinnedPaths]);

  const togglePin = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    e.stopPropagation();
    const availablePaths = new Set(currentSections.flatMap((s) => s.items.map((i) => i.path)));
    setPinnedPaths((prev) => {
      const validPrev = prev.filter((p) => availablePaths.has(p));
      let next: string[];
      if (validPrev.includes(path)) {
        next = validPrev.filter((p) => p !== path);
        setPinLimitMsg(null);
      } else {
        if (validPrev.length >= MAX_PINNED_ITEMS) {
          setPinLimitMsg(`अधिकतम ${toNepaliNum(MAX_PINNED_ITEMS)} वटा मेनु मात्र पिन गर्न मिल्छ — नयाँ थप्न पहिले कुनै एक हटाउनुहोस्।`);
          setTimeout(() => setPinLimitMsg(null), 3500);
          return validPrev;
        }
        next = [...validPrev, path];
        setPinLimitMsg(null);
      }
      try {
        localStorage.setItem(pinStorageKey, JSON.stringify(next));
      } catch {}
      if (!isPublic && user?.id) {
        api.put('/auth/preferences/pins', { pinnedPaths: next }).catch(() => {});
      }
      return next;
    });
  };

  const visibleSections = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    const pinnedSet = new Set(allPinnedItems.map((i) => i.path));
    const seenPaths = new Set<string>();

    return currentSections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter((it) => {
          // Avoid rendering duplicates across sections or between Pinned and lower sections
          if (!q && pinnedSet.has(it.path)) return false;
          if (seenPaths.has(it.path)) return false;
          seenPaths.add(it.path);
          if (!q) return true;
          return (
            it.label.toLowerCase().includes(q) ||
            (it.badge || '').toLowerCase().includes(q) ||
            it.path.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [currentSections, allPinnedItems, sidebarQuery]);

  useEffect(() => {
    setIsMobileOpen(false);
    // Ensure section with active route stays open
    currentSections.forEach((sec) => {
      const isCurrentActive = sec.items.some((item) =>
        item.path === '/' || item.path === '/app'
          ? location.pathname === item.path
          : location.pathname.startsWith(item.path)
      );
      if (isCurrentActive) {
        setOpenSections((prev) => ({ ...prev, [sec.title]: true }));
      }
    });
  }, [location.pathname, isPublic]);

  const toggleSection = (title: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [title]: prev[title] === undefined ? false : !prev[title],
    }));
  };

  const navContent = (
    <>
      {/* Brand Header with Collapse Toggle */}
      <div
        style={{
          padding: isCollapsed ? '0.9rem 0.5rem' : '0.9rem 0.9rem',
          borderBottom: `1px solid ${S.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          gap: '0.6rem',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              overflow: 'hidden',
              flexShrink: 0,
              boxShadow: '0 2px 10px rgba(25,71,140,0.4)',
              background: '#19478C',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1.5px solid rgba(220,20,60,0.65)',
            }}
            title={palikaName}
          >
            <img
              src="/municipal-digital-twins-logo.png"
              alt="Municipal Digital Twins"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={(e) => {
                const target = e.currentTarget;
                target.style.display = 'none';
                if (target.parentElement) {
                  target.parentElement.style.background = 'linear-gradient(135deg, #2460B9, #19478C)';
                  target.parentElement.innerHTML = `<span style="color:#fff;font-weight:800;font-size:0.85rem">${tenantBadge}</span>`;
                }
              }}
            />
          </div>
          {!isCollapsed && (
            <div style={{ minWidth: 0 }}>
              <div style={{ color: '#ffffff', fontWeight: 700, fontSize: '0.82rem', lineHeight: 1.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {palikaName}
              </div>
              <div style={{ color: S.sectionLabel, fontSize: '0.68rem', marginTop: '1px' }}>
                एकीकृत कार्यालय प्रणाली v2.0
              </div>
            </div>
          )}
        </div>
        {!isCollapsed && (
          <button
            type="button"
            onClick={toggleCollapse}
            title="साइडबार खुम्च्याउनुहोस्"
            style={{
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#cbd5e1',
              borderRadius: '6px',
              width: '26px',
              height: '26px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <ChevronsLeft size={14} />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {isCollapsed && (
        <div style={{ padding: '0.5rem 0', display: 'flex', justifyContent: 'center', borderBottom: `1px solid ${S.border}` }}>
          <button
            type="button"
            onClick={toggleCollapse}
            title="साइडबार खोल्नुहोस्"
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.14)',
              color: '#e2e8f0',
              borderRadius: '6px',
              width: '32px',
              height: '28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronsRight size={15} />
          </button>
        </div>
      )}

      {/* Quick Module Filter Search */}
      {!isCollapsed && (
        <div style={{ padding: '0.6rem 0.65rem 0.35rem', flexShrink: 0 }}>
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', color: '#DBEAFE' }} />
            <input
              type="text"
              className="sidebar-search"
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              placeholder="मोड्युल खोज्नुहोस् (जस्तै: चलानी, योजना)..."
              style={{
                width: '100%',
                padding: '0.38rem 1.6rem 0.38rem 1.75rem',
                borderRadius: '7px',
                border: '1px solid rgba(255,255,255,0.26)',
                backgroundColor: '#19478C',
                color: '#ffffff',
                fontSize: '0.76rem',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            {sidebarQuery && (
              <button
                type="button"
                onClick={() => setSidebarQuery('')}
                style={{ position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#E2E8F0', cursor: 'pointer', padding: 0 }}
                title="खाली गर्नुहोस्"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Nav Sections with Collapsible Accordion */}
      <div style={{ flex: 1, overflowY: 'auto', padding: isCollapsed ? '0.5rem 0.35rem' : '0.45rem 0.625rem' }}>
        {/* Pin Limit Warning */}
        {!isCollapsed && pinLimitMsg && (
          <div
            style={{
              marginBottom: '0.55rem',
              padding: '0.45rem 0.6rem',
              borderRadius: '7px',
              backgroundColor: 'rgba(251, 191, 36, 0.16)',
              border: '1px solid rgba(251, 191, 36, 0.5)',
              color: '#FEF3C7',
              fontSize: '0.72rem',
              lineHeight: 1.4,
              fontWeight: 600,
            }}
          >
            {pinLimitMsg}
          </div>
        )}

        {/* Pinned Quick Favorites (Up to 10 per user) */}
        {!isCollapsed && !sidebarQuery.trim() && allPinnedItems.length > 0 && (
          <div style={{ marginBottom: '0.7rem', paddingBottom: '0.55rem', borderBottom: `1px solid ${S.border}` }}>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#fbbf24', padding: '0.2rem 0.5rem', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Star size={11} fill="#fbbf24" color="#fbbf24" /> प्रमुख छिटो मेनु (Pinned)
              </span>
              <span
                style={{
                  backgroundColor: 'rgba(251, 191, 36, 0.18)',
                  color: '#FDE68A',
                  border: '1px solid rgba(251, 191, 36, 0.4)',
                  borderRadius: '999px',
                  padding: '0 6px',
                  fontSize: '0.65rem',
                  fontWeight: 800,
                }}
                title={`अधिकतम ${toNepaliNum(MAX_PINNED_ITEMS)} वटा मेनु पिन गर्न सकिन्छ`}
              >
                {toNepaliNum(allPinnedItems.length)}/{toNepaliNum(MAX_PINNED_ITEMS)}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
              {allPinnedItems.map((item) => (
                <NavLink
                  key={`pin-${item.path}`}
                  to={item.path}
                  end={item.path === '/' || item.path === '/app'}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.55rem',
                    padding: '0.4rem 0.55rem',
                    borderRadius: '7px',
                    textDecoration: 'none',
                    fontSize: '0.79rem',
                    fontWeight: isActive ? 700 : 500,
                    color: isActive ? S.textActive : '#e2e8f0',
                    backgroundColor: isActive ? S.bgActive : 'rgba(255,255,255,0.04)',
                    borderLeft: isActive ? '3px solid #dc2626' : '3px solid transparent',
                  })}
                >
                  <span style={{ flexShrink: 0 }}>{item.icon}</span>
                  <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
                  <button
                    type="button"
                    onClick={(e) => togglePin(e, item.path)}
                    title="पिन हटाउनुहोस्"
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: '1px',
                      cursor: 'pointer',
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      opacity: 0.9,
                    }}
                  >
                    <Star size={11} fill="#fbbf24" color="#fbbf24" />
                  </button>
                </NavLink>
              ))}
            </div>
          </div>
        )}

        {visibleSections.map((section) => {
          const isOpen = sidebarQuery.trim() ? true : (openSections[section.title] ?? false);
          const hasActiveItem = section.items.some((item) =>
            item.path === '/' || item.path === '/app'
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path)
          );

          return (
            <div key={section.title} style={{ marginBottom: isCollapsed ? '0.45rem' : '0.65rem' }}>
              {/* Section Accordion Header */}
              {!isCollapsed && (
              <button
                type="button"
                onClick={() => toggleSection(section.title)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.35rem 0.5rem',
                  marginBottom: '0.2rem',
                  borderRadius: '6px',
                  transition: 'background 0.15s ease',
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      color: hasActiveItem ? '#ffffff' : S.sectionLabel,
                    }}
                  >
                    {section.title}
                  </span>
                  <span
                    style={{
                      fontSize: '0.64rem',
                      padding: '1px 6px',
                      borderRadius: '10px',
                      backgroundColor: hasActiveItem ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.12)',
                      color: hasActiveItem ? '#ffffff' : '#EFF6FF',
                      fontWeight: 700,
                    }}
                  >
                    {section.items.length}
                  </span>
                </div>
                <ChevronDown
                  size={14}
                  style={{
                    color: hasActiveItem ? '#ffffff' : S.sectionLabel,
                    transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)',
                    transition: 'transform 0.2s ease',
                    opacity: 0.95,
                  }}
                />
              </button>
              )}

              {/* Nav Items */}
              {(isOpen || isCollapsed) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                  {section.items.map((item) => {
                    if (item.comingSoon) {
                      if (isCollapsed) return null;
                      return (
                        <div
                          key={item.path}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.625rem',
                            padding: '0.5rem 0.625rem',
                            borderRadius: '8px',
                            fontSize: '0.825rem',
                            fontWeight: 400,
                            color: 'rgba(239, 246, 255, 0.7)',
                            backgroundColor: 'transparent',
                            cursor: 'not-allowed',
                          }}
                          title="यो सुविधा निर्माण हुँदैछ"
                        >
                          <span style={{ opacity: 0.72, flexShrink: 0 }}>{item.icon}</span>
                          <span style={{ flex: 1, lineHeight: 1.3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            {item.label}
                            <span style={{ fontSize: '0.6rem', background: 'rgba(255,255,255,0.05)', padding: '2px 5px', borderRadius: '4px', letterSpacing: '0.05em' }}>
                              Coming Soon
                            </span>
                          </span>
                        </div>
                      );
                    }

                    const isPinned = pinnedPaths.includes(item.path);
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === '/' || item.path === '/app'}
                        title={item.label}
                        style={({ isActive }) => ({
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: isCollapsed ? 'center' : 'flex-start',
                          gap: '0.6rem',
                          padding: isCollapsed ? '0.52rem 0.35rem' : '0.46rem 0.58rem',
                          borderRadius: '8px',
                          textDecoration: 'none',
                          fontSize: '0.82rem',
                          fontWeight: isActive ? 700 : 500,
                          color: isActive ? S.textActive : S.text,
                          backgroundColor: isActive ? S.bgActive : 'transparent',
                          borderLeft: isActive ? '3.5px solid #dc2626' : '3.5px solid transparent',
                          boxShadow: isActive ? '0 2px 8px rgba(15,76,129,0.4)' : 'none',
                          transition: 'all 0.15s ease',
                          position: 'relative',
                        })}
                        onMouseEnter={(e) => {
                          const el = e.currentTarget;
                          if (!el.classList.contains('active')) {
                            el.style.backgroundColor = S.bgHover;
                            el.style.color = '#ffffff';
                          }
                        }}
                        onMouseLeave={(e) => {
                          const el = e.currentTarget;
                          if (!el.classList.contains('active')) {
                            el.style.backgroundColor = 'transparent';
                            el.style.color = S.text;
                          }
                        }}
                      >
                        <span style={{ opacity: 0.9, flexShrink: 0 }}>{item.icon}</span>
                        {!isCollapsed && (
                        <span style={{ flex: 1, lineHeight: 1.3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.3rem', minWidth: 0 }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>
                          <button
                            type="button"
                            onClick={(e) => togglePin(e, item.path)}
                            title={isPinned ? 'पिन हटाउनुहोस्' : 'शीर्षमा पिन गर्नुहोस्'}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: '1px',
                              cursor: 'pointer',
                              opacity: isPinned ? 1 : 0.48,
                              flexShrink: 0,
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <Star size={11} fill={isPinned ? '#fbbf24' : 'none'} color={isPinned ? '#fbbf24' : '#E2E8F0'} />
                          </button>
                        </span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div
        style={{
          padding: isCollapsed ? '0.75rem 0.5rem' : '0.8rem 1rem',
          borderTop: `1px solid ${S.border}`,
          fontSize: '0.72rem',
          color: S.sectionLabel,
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'flex-start',
          gap: '0.5rem',
        }}
        title={palikaName}
      >
        <Settings size={13} />
        {!isCollapsed && <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{palikaName}</span>}
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Toggle */}
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        style={{
          position: 'fixed',
          bottom: '1.5rem',
          right: '1.5rem',
          zIndex: 1000,
          width: '52px',
          height: '52px',
          borderRadius: '50%',
          backgroundColor: '#0284c7',
          color: '#ffffff',
          border: 'none',
          cursor: 'pointer',
          boxShadow: '0 4px 16px rgba(2,132,199,0.4)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        className="sidebar-mobile-toggle"
        aria-label="Toggle navigation menu"
      >
        {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 900,
          }}
          className="sidebar-overlay"
        />
      )}

      {/* Desktop Sidebar */}
      <aside
        style={{
          width: isCollapsed ? '68px' : '256px',
          transition: 'width 0.2s ease',
          backgroundColor: S.bg,
          display: 'flex',
          flexDirection: 'column',
          height: 'calc(100vh - 68px)',
          position: 'sticky',
          top: '68px',
          flexShrink: 0,
          boxShadow: S.shadow,
        }}
        className="sidebar-desktop"
      >
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      <aside
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '280px',
          height: '100vh',
          backgroundColor: S.bg,
          boxShadow: '4px 0 24px rgba(0,0,0,0.3)',
          zIndex: 950,
          flexDirection: 'column',
          transform: isMobileOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          overflowY: 'auto',
        }}
        className="sidebar-mobile"
      >
        <div
          style={{
            padding: '1rem',
            borderBottom: `1px solid ${S.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#ffffff' }}>
            🏛️ पालिका डिजिटल ट्विन
          </span>
          <button
            onClick={() => setIsMobileOpen(false)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: S.sectionLabel, padding: '4px' }}
          >
            <X size={20} />
          </button>
        </div>
        {navContent}
      </aside>
    </>
  );
};

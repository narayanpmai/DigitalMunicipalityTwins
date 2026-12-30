import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, FileCheck2, BookOpen, Bell, MessageSquareWarning } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import './shell.css';

interface BottomNavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

const ITEMS: BottomNavItem[] = [
  { to: '/', label: 'गृहपृष्ठ', icon: <Home size={20} />, end: true },
  { to: '/citizen-services', label: 'ई-सिफारिस', icon: <FileCheck2 size={20} /> },
  { to: '/badapatra', label: 'बडापत्र', icon: <BookOpen size={20} /> },
  { to: '/notices', label: 'सूचना', icon: <Bell size={20} /> },
  { to: '/complaints', label: 'गुनासो', icon: <MessageSquareWarning size={20} /> },
];

export const PublicMobileBottomNav: React.FC = () => {
  const { isPathAllowed } = useTenant();
  const visibleItems = ITEMS.filter((item) => item.to === '/' || isPathAllowed(item.to));

  if (visibleItems.length < 2) return null;

  return (
    <nav className="dt-pub-bottom-nav" aria-label="मोबाइल द्रुत नेभिगेसन">
      {visibleItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `dt-pub-bottom-nav__item${isActive ? ' is-active' : ''}`}
        >
          <span className="dt-pub-bottom-nav__icon" aria-hidden="true">
            {item.icon}
          </span>
          <span className="dt-pub-bottom-nav__label">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
};

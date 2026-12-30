import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { GovPublicHeader } from '../components/layout/GovPublicHeader';
import { GovPublicFooter } from '../components/layout/GovPublicFooter';
import { PublicMobileBottomNav } from '../components/layout/PublicMobileBottomNav';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { CitizenLiveChatWidget } from '../components/chat/CitizenLiveChatWidget';

export const PublicLayout: React.FC = () => {
  const { pathname } = useLocation();
  const isHomePage = pathname === '/' || pathname === '/index.html';

  return (
    <div
      className="app-container public-portal-layout gov-public-shell"
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        backgroundColor: '#f4f7fb',
      }}
    >
      <GovPublicHeader />
      <main
        className="page-body public-page-body"
        style={{
          flex: 1,
          minWidth: 0,
          width: '100%',
          padding: 0,
        }}
      >
        <ErrorBoundary>
          {isHomePage ? (
            <Outlet />
          ) : (
            <div className="gov-container gov-public-page-frame">
              <Outlet />
            </div>
          )}
        </ErrorBoundary>
      </main>
      <GovPublicFooter />
      {/* 24/7 Citizen AI, Grievance Live Chat & WhatsApp Integration */}
      <CitizenLiveChatWidget />
      <PublicMobileBottomNav />
    </div>
  );
};

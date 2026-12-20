import React, { useState, useCallback } from 'react';
import { Navbar, AdminBreadcrumb } from './Navbar';
import { Sidebar } from './Sidebar';

interface StaffWorkspaceShellProps {
  children: React.ReactNode;
  showBreadcrumb?: boolean;
}

/**
 * Unified responsive shell for authenticated staff/admin routes (/app/* and AdminApp).
 * Coordinates the mobile sidebar drawer state between Navbar and Sidebar.
 */
export const StaffWorkspaceShell: React.FC<StaffWorkspaceShellProps> = ({
  children,
  showBreadcrumb = true,
}) => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggleMobileSidebar = useCallback(() => {
    setMobileSidebarOpen((prev) => !prev);
  }, []);

  const closeMobileSidebar = useCallback(() => {
    setMobileSidebarOpen(false);
  }, []);

  return (
    <div className="app-container">
      <div className="main-content">
        <Navbar
          isMobileMenuOpen={mobileSidebarOpen}
          onMobileMenuToggle={toggleMobileSidebar}
        />
        <div className="dt-staff-shell-row">
          <Sidebar
            mobileOpen={mobileSidebarOpen}
            onMobileClose={closeMobileSidebar}
          />
          <main className="page-body">
            {showBreadcrumb && <AdminBreadcrumb />}
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};

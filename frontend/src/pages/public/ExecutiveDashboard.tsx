import React from 'react';

const LazyDashboardOverview = React.lazy(() => import('../../features/dashboard/DashboardOverview'));

/**
 * ExecutiveDashboard:
 * Merged into the Unified Command Center (DashboardOverview).
 * Preserves route `/app/executive-dashboard` with `defaultTab="executive"`
 * for seamless backward compatibility and deep linking.
 */
export default function ExecutiveDashboard() {
  return (
    <React.Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>ड्यासबोर्ड लोड हुँदैछ...</div>}>
      <LazyDashboardOverview defaultTab="executive" />
    </React.Suspense>
  );
}

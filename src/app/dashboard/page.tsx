import { Suspense } from 'react';
import { ShimmerCard, ShimmerTable } from '@/components/ui/ShimmerLoader';
import { getDashboardStats, isServerAdmin } from '@/lib/server/api';

import DashboardHomeRedirect from './components/DashboardHomeRedirect';
import DashboardCriticalAlerts from './components/DashboardCriticalAlerts';
import DashboardStatsSection from './components/DashboardStatsSection';
import DashboardChartsSection from './components/DashboardChartsSection';
import DashboardAlertsInterventionsSection from './components/DashboardAlertsInterventionsSection';
import DashboardCropHealthSection from './components/DashboardCropHealthSection';
import DashboardWeatherSection from './components/DashboardWeatherSection';

/**
 * The admin dashboard is authorized by ROLE on the backend — every /admin-dashboard/* endpoint is
 * under `@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")`.
 *
 * The gate is applied HERE, on the server, before anything renders. It used to be six client-side
 * <RoleGuard> wrappers, which don't stop a server component from running: for a non-admin the
 * server still fetched all six sections and streamed their markup, and only then did the browser
 * hide them. Now a non-admin renders one small redirect component and issues no API calls at all.
 */
export default async function DashboardPage() {
  const isAdmin = await isServerAdmin();

  if (!isAdmin) {
    // Non-admins (extension workers etc.) get bounced to their actual workspace.
    return <DashboardHomeRedirect />;
  }

  const dashboardStats = await getDashboardStats();

  return (
    <div className="min-h-screen bg-app text-content font-sans antialiased">
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8">

        <DashboardHomeRedirect />

        {/* Critical Alerts Banner */}
        <Suspense fallback={null}>
          <DashboardCriticalAlerts />
        </Suspense>

        {/* Primary Stats Grid */}
        <Suspense fallback={
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <ShimmerCard /><ShimmerCard /><ShimmerCard /><ShimmerCard />
          </div>
        }>
          <DashboardStatsSection />
        </Suspense>

        {/* Charts Analytics Section */}
        {dashboardStats && <DashboardChartsSection dashboardStats={dashboardStats} />}

        {/* Alerts and Active Interventions */}
        <Suspense fallback={<ShimmerTable />}>
          <DashboardAlertsInterventionsSection />
        </Suspense>

        {/* Regional Crop Health Monitoring */}
        <Suspense fallback={<ShimmerTable />}>
          <DashboardCropHealthSection />
        </Suspense>

        {/* Real-time Weather Grid */}
        <Suspense fallback={
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
            <ShimmerCard /><ShimmerCard /><ShimmerCard />
          </div>
        }>
          <DashboardWeatherSection />
        </Suspense>

      </div>
    </div>
  );
}

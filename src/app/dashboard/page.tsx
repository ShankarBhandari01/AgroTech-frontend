import { Suspense } from 'react';
import { ShimmerCard, ShimmerChart, ShimmerTable } from '@/components/ui/ShimmerLoader';
import { getServerDashboardApi } from '@/lib/server/api';
import { RoleGuard } from '@/components/auth/RoleGuard';

import DashboardHomeRedirect from './components/DashboardHomeRedirect';
import DashboardCriticalAlerts from './components/DashboardCriticalAlerts';
import DashboardStatsSection from './components/DashboardStatsSection';
import DashboardChartsSection from './components/DashboardChartsSection';
import DashboardAlertsInterventionsSection from './components/DashboardAlertsInterventionsSection';
import DashboardCropHealthSection from './components/DashboardCropHealthSection';
import DashboardWeatherSection from './components/DashboardWeatherSection';

// The admin dashboard is authorized by ROLE on the backend — every /admin-dashboard/* endpoint is
// under `@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")`. The page therefore gates its sections
// on the same roles. It previously used <PermissionGuard resource="alert|report|crop" …>, but those
// fine-grained permission strings are never seeded/granted to the ADMIN role, so every section
// evaluated false and the page rendered blank for anyone who wasn't SUPER_ADMIN. See RoleGuard.
const DASHBOARD_ROLES = ['ADMIN', 'SUPER_ADMIN'];

export default async function DashboardPage() {
  let dashboardStats = null;
  try {
    const api = await getServerDashboardApi();
    dashboardStats = await api.getDashboardStatsReports();
  } catch (e: any) {
    console.warn("Could not load dashboard stats (likely permission denied):", e.message);
  }

  return (
    <div className="min-h-screen bg-app text-content font-sans antialiased">
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8">

        {/* Non-admins (extension workers etc.) can't see any of the admin-gated sections below — send
            them to their actual workspace instead of showing a blank page. */}
        <DashboardHomeRedirect />

        {/* Critical Alerts Banner */}
        <RoleGuard roles={DASHBOARD_ROLES}>
          <Suspense fallback={null}>
            <DashboardCriticalAlerts />
          </Suspense>
        </RoleGuard>

        {/* Primary Stats Grid */}
        <RoleGuard roles={DASHBOARD_ROLES}>
          <Suspense fallback={
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
              <ShimmerCard /><ShimmerCard /><ShimmerCard /><ShimmerCard />
            </div>
          }>
            <DashboardStatsSection />
          </Suspense>
        </RoleGuard>

        {/* Charts Analytics Section */}
        <RoleGuard roles={DASHBOARD_ROLES}>
          {dashboardStats && (
             <DashboardChartsSection dashboardStats={dashboardStats} />
          )}
        </RoleGuard>

        {/* Alerts and Active Interventions */}
        <RoleGuard roles={DASHBOARD_ROLES}>
          <Suspense fallback={<ShimmerTable />}>
            <DashboardAlertsInterventionsSection />
          </Suspense>
        </RoleGuard>

        {/* Regional Crop Health Monitoring */}
        <RoleGuard roles={DASHBOARD_ROLES}>
          <Suspense fallback={<ShimmerTable />}>
            <DashboardCropHealthSection />
          </Suspense>
        </RoleGuard>

        {/* Real-time Weather Grid */}
        <RoleGuard roles={DASHBOARD_ROLES}>
          <Suspense fallback={
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              <ShimmerCard /><ShimmerCard /><ShimmerCard />
            </div>
          }>
            <DashboardWeatherSection />
          </Suspense>
        </RoleGuard>

      </div>
    </div>
  );
}

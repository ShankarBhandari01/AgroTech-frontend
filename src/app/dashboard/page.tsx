import { Suspense } from 'react';
import { ShimmerCard, ShimmerChart, ShimmerTable } from '@/components/ui/ShimmerLoader';
import { getServerDashboardApi } from '@/lib/server/api';
import { PermissionGuard } from '@/components/auth/PermissionGuard';

import DashboardCriticalAlerts from './components/DashboardCriticalAlerts';
import DashboardStatsSection from './components/DashboardStatsSection';
import DashboardChartsSection from './components/DashboardChartsSection';
import DashboardAlertsInterventionsSection from './components/DashboardAlertsInterventionsSection';
import DashboardCropHealthSection from './components/DashboardCropHealthSection';
import DashboardWeatherSection from './components/DashboardWeatherSection';

export default async function DashboardPage() {
  // We can fetch data that is needed for Client Components ahead of time here
  // or pass promises. We'll fetch stats here to pass to DashboardChartsSection.
  let dashboardStats = null;
  try {
    const api = await getServerDashboardApi();
    dashboardStats = await api.getDashboardStatsReports();
  } catch (e: any) {
    console.warn("Could not load dashboard stats (likely permission denied):", e.message);
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="p-3 md:p-6 space-y-4 md:space-y-6">
        
        {/* Critical Alerts Banner */}
        <PermissionGuard resource="alert" action="read">
          <Suspense fallback={null}>
            <DashboardCriticalAlerts />
          </Suspense>
        </PermissionGuard>

        {/* Stats Grid */}
        <PermissionGuard resource="report" action="read">
          <Suspense fallback={
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4">
              <ShimmerCard /><ShimmerCard /><ShimmerCard /><ShimmerCard />
            </div>
          }>
            <DashboardStatsSection />
          </Suspense>
        </PermissionGuard>

        {/* Charts (Client Component) */}
        <PermissionGuard resource="report" action="read">
          {dashboardStats && (
             <DashboardChartsSection dashboardStats={dashboardStats} />
          )}
        </PermissionGuard>

        {/* Alerts and Interventions */}
        <PermissionGuard resource="alert" action="read">
          <Suspense fallback={<ShimmerTable />}>
            <DashboardAlertsInterventionsSection />
          </Suspense>
        </PermissionGuard>

        {/* Crop Health */}
        <PermissionGuard resource="crop" action="read">
          <Suspense fallback={<ShimmerTable />}>
            <DashboardCropHealthSection />
          </Suspense>
        </PermissionGuard>

        {/* Weather Grid */}
        <PermissionGuard resource="map" action="read">
          <Suspense fallback={
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              <ShimmerCard /><ShimmerCard /><ShimmerCard />
            </div>
          }>
            <DashboardWeatherSection />
          </Suspense>
        </PermissionGuard>

      </div>
    </div>
  );
}

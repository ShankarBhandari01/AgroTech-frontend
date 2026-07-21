import { getServerDashboardApi } from '@/lib/server/api';
import StatsCard from '@/components/StatsCard';
import { AlertTriangle, Users, MapPin, Zap, Clock, CheckCircle, TrendingDown } from 'lucide-react';

export default async function DashboardStatsSection() {
  const api = await getServerDashboardApi();
  let dashboardStats;
  try {
    dashboardStats = await api.getDashboardStatsReports();
  } catch (e) {
    return null;
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4">
        <StatsCard
          title="Active Alerts"
          value={dashboardStats?.dashboardStats?.total_alerts ?? 0}
          subtitle={`${dashboardStats?.dashboardStats.critical_alerts} critical`}
          icon={<AlertTriangle className="w-5 h-5 text-red-600" />}
          variant="critical"
          trend={{ value: 2, label: 'vs last week' }}
        />
        <StatsCard
          title="Farmers at Risk"
          value={dashboardStats!.dashboardStats.farmers_at_risk?.toLocaleString()}
          subtitle="across 6 regions"
          icon={<Users className="w-5 h-5 text-orange-600" />}
          variant="warning"
        />
        <StatsCard
          title="Hectares Affected"
          value={`${(dashboardStats!.dashboardStats.hectares_at_risk / 1000).toFixed(1)}k`}
          subtitle="under monitoring"
          icon={<MapPin className="w-5 h-5 text-stone-500" />}
        />
        <StatsCard
          title="Active Interventions"
          value={dashboardStats!.dashboardStats.active_interventions}
          subtitle={`${dashboardStats?.dashboardStats.alerts_resolved_this_week} resolved this week`}
          icon={<Zap className="w-5 h-5 text-green-600" />}
          variant="success"
          trend={{ value: -1, label: 'vs last week' }}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 md:gap-4">
        <StatsCard
          title="Avg Response Time"
          value={`${dashboardStats?.dashboardStats?.avg_response_time_hours}h`}
          subtitle="from alert to intervention"
          icon={<Clock className="w-5 h-5 text-blue-500" />}
        />
        <StatsCard
          title="Alerts Resolved"
          value={dashboardStats!.dashboardStats?.alerts_resolved_this_week}
          subtitle="this week"
          icon={<CheckCircle className="w-5 h-5 text-green-600" />}
          variant="success"
        />
        <StatsCard
          title="Yield Forecast"
          value="58%"
          subtitle="of expected — below average"
          icon={<TrendingDown className="w-5 h-5 text-orange-500" />}
          variant="warning"
        />
      </div>
    </div>
  );
}

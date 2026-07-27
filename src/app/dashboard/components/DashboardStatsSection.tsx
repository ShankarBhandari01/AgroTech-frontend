import { getServerDashboardApi } from '@/lib/server/api';
import StatsCard from '@/components/StatsCard';
import { AlertTriangle, Users, MapPin, Zap, Clock, CheckCircle2, TrendingDown } from 'lucide-react';

export default async function DashboardStatsSection() {
  const api = await getServerDashboardApi();
  let dashboardStats;
  try {
    dashboardStats = await api.getDashboardStatsReports();
  } catch (e) {
    return null;
  }

  const stats = dashboardStats?.dashboardStats;
  if (!stats) return null;

  return (
    <div className="space-y-4">
      {/* Primary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatsCard
          title="Active Alerts"
          value={stats.total_alerts ?? 0}
          subtitle={`${stats.critical_alerts ?? 0} critical emergency alerts`}
          icon={<AlertTriangle className="w-5 h-5 text-rose-600" />}
          variant="critical"
          trend={{ value: 2, label: 'vs last week' }}
        />
        <StatsCard
          title="Farmers at Risk"
          value={stats.farmers_at_risk?.toLocaleString() ?? 0}
          subtitle="across 6 monitoring regions"
          icon={<Users className="w-5 h-5 text-amber-700" />}
          variant="warning"
        />
        <StatsCard
          title="Hectares Affected"
          value={`${((stats.hectares_at_risk ?? 0) / 1000).toFixed(1)}k`}
          subtitle="monitored cropland area"
          icon={<MapPin className="w-5 h-5 text-slate-600" />}
        />
        <StatsCard
          title="Active Interventions"
          value={stats.active_interventions ?? 0}
          subtitle={`${stats.alerts_resolved_this_week ?? 0} resolved this week`}
          icon={<Zap className="w-5 h-5 text-emerald-600" />}
          variant="success"
          trend={{ value: -1, label: 'vs last week' }}
        />
      </div>

      {/* Secondary Efficiency KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        <StatsCard
          title="Avg Response Time"
          value={`${stats.avg_response_time_hours ?? 4}h`}
          subtitle="from alert to agent deployment"
          icon={<Clock className="w-5 h-5 text-sky-600" />}
        />
        <StatsCard
          title="Alerts Resolved"
          value={stats.alerts_resolved_this_week ?? 0}
          subtitle="successfully mitigated this week"
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
          variant="success"
        />
        <StatsCard
          title="Yield Forecast Vigor"
          value="58%"
          subtitle="of expected yield — moderate stress"
          icon={<TrendingDown className="w-5 h-5 text-amber-600" />}
          variant="warning"
        />
      </div>
    </div>
  );
}

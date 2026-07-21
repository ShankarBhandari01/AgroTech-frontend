import { getServerDashboardApi } from '@/lib/server/api';
import { AlertTriangle } from 'lucide-react';

export default async function DashboardCriticalAlerts() {
  const api = await getServerDashboardApi();
  let alertsReport;
  try {
    alertsReport = await api.getActiveAlerts();
  } catch (e) {
    return null;
  }

  const criticalAlerts = alertsReport?.activeAlerts?.filter(
    (a) => a.level === "critical" && a.status === "active"
  ) || [];

  if (criticalAlerts.length === 0) return null;

  return (
    <div className="bg-red-600 text-white rounded-lg md:rounded-xl p-3 md:p-4 flex flex-col md:flex-row md:items-center gap-3 md:gap-4 shadow-lg">
      <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center flex-shrink-0">
        <AlertTriangle className="w-5 h-5 animate-pulse" />
      </div>
      <div className="flex-1">
        <div className="font-bold text-sm uppercase tracking-wide mb-0.5">⚠ Critical Alert Active</div>
        <div className="text-red-100 text-xs md:text-sm truncate">
          {criticalAlerts[0].title} — {criticalAlerts[0].region_name}
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <div className="text-xl md:text-2xl font-bold">
          {criticalAlerts[0].affected_farmers?.toLocaleString() ?? 0}
        </div>
        <div className="text-red-200 text-xs">farmers at risk</div>
      </div>
    </div>
  );
}

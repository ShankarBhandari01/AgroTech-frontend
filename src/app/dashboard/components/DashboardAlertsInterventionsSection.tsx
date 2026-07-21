import { getServerDashboardApi } from '@/lib/server/api';
import AlertCard from '@/components/AlertCard';

export default async function DashboardAlertsInterventionsSection() {
  const api = await getServerDashboardApi();
  // Fetch these in parallel
  let alertsReport, interventions;
  try {
    [alertsReport, interventions] = await Promise.all([
      api.getActiveAlerts(),
      api.getCurrentIntervention()
    ]);
  } catch (e) {
    return null;
  }

  const activeAlerts = alertsReport?.activeAlerts?.filter(
    (a) => a.status === "active" || a.status === "acknowledged"
  ) || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
      <div>
        <div className="flex items-center justify-between mb-3 gap-2">
          <h2 className="section-title text-base md:text-lg truncate">Active Alerts</h2>
          <a href="/dashboard/alerts" className="text-xs md:text-sm text-forest-600 hover:text-forest-700 font-medium flex-shrink-0">View all →</a>
        </div>
        <div className="space-y-2 md:space-y-3">
          {activeAlerts.slice(0, 3).map(alert => (
            <AlertCard key={alert.id} alert={alert} compact />
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3 gap-2">
          <h2 className="section-title text-base md:text-lg truncate">Current Interventions</h2>
          <a href="/dashboard/reports" className="text-xs md:text-sm text-forest-600 hover:text-forest-700 font-medium flex-shrink-0">View all →</a>
        </div>
        <div className="space-y-2 md:space-y-3">
          {interventions?.currentInterventions?.map(iv => (
            <div key={iv.id} className="bg-white rounded-lg md:rounded-xl border border-stone-200 p-3 md:p-4">
              <div className="flex items-start gap-2 md:gap-3">
                <div className={`w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 ${iv.status === 'completed' ? 'bg-green-500' : iv.status === 'in_progress' ? 'bg-blue-500' : 'bg-stone-400'}`} />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-xs md:text-sm text-stone-800 truncate">{iv.worker_name}</div>
                  <div className="text-xs text-stone-500 truncate">{iv.region_name} — {iv.type.replace(/_/g, ' ')}</div>
                  <div className="text-xs text-stone-400 mt-1 line-clamp-1">{iv.notes}</div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 whitespace-nowrap ${iv.status === 'completed' ? 'bg-green-100 text-green-700' :
                  iv.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                    'bg-stone-100 text-stone-600'
                  }`}>
                  {iv.status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

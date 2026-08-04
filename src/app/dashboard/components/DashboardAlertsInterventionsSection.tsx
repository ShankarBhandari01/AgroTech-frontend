import { getServerDashboardApi } from '@/lib/server/api';
import AlertCard from '@/components/AlertCard';
import { ArrowRight, Bell, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

export default async function DashboardAlertsInterventionsSection() {
  const api = await getServerDashboardApi();
  let alertsReport, interventions;
  try {
    [alertsReport, interventions] = await Promise.all([
      api.getActiveAlerts(),
      api.getCurrentIntervention()
    ]);
  } catch (e) {
    return null;
  }

  // getActiveAlerts() returns the alert array directly (backend `data` is List<ActiveAlertItem>,
  // now shaped to the Alert contract with real `level`/`status`). The old code read `.activeAlerts`
  // off the array (always undefined) and filtered on a `status` that didn't exist — so nothing
  // rendered. Guard both shapes, then filter on the now-real status.
  const alertsList: any[] = Array.isArray(alertsReport)
    ? alertsReport
    : (alertsReport?.activeAlerts ?? alertsReport?.alerts ?? []);
  const activeAlerts = alertsList.filter(
    (a: any) => a.status === "active" || a.status === "acknowledged"
  );

  // getCurrentIntervention() likewise returns the array directly (List<InterventionItem>:
  // id/title/assignedTo/interventionType/status/date).
  const interventionList: any[] = Array.isArray(interventions)
    ? interventions
    : (interventions?.currentInterventions ?? interventions?.interventions ?? []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
      {/* Active Alerts Column */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-rose-50 border border-rose-200/60 rounded-lg text-rose-700">
              <Bell className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-content tracking-tight">Active Alerts</h2>
          </div>
          <Link
            href="/dashboard/alerts"
            className="text-xs font-semibold text-primary-strong hover:text-primary-strong flex items-center gap-1 transition"
          >
            View all alerts <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="space-y-2.5">
          {activeAlerts.slice(0, 3).map((alert: any) => (
            <AlertCard key={alert.id} alert={alert} compact />
          ))}
        </div>
      </div>

      {/* Current Interventions Column */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-sky-50 border border-sky-200/60 rounded-lg text-sky-700">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-content tracking-tight">Current Interventions</h2>
          </div>
          <Link
            href="/dashboard/reports"
            className="text-xs font-semibold text-primary-strong hover:text-primary-strong flex items-center gap-1 transition"
          >
            View all reports <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="space-y-2.5">
          {interventionList.length === 0 && (
            <div className="bg-surface rounded-2xl border border-dashed border-line p-4 text-xs text-faint text-center">
              No active interventions.
            </div>
          )}
          {interventionList.map((iv: any) => (
            <div
              key={iv.id}
              className="bg-surface rounded-2xl border border-line/80 p-4 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] hover:shadow-[0_4px_12px_0_rgba(0,0,0,0.06)] hover:-translate-y-[1px] transition-all"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 ${
                    iv.status === 'completed'
                      ? 'bg-emerald-500 ring-4 ring-emerald-100'
                      : iv.status === 'in_progress'
                      ? 'bg-sky-500 ring-4 ring-sky-100'
                      : 'bg-slate-400'
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs md:text-sm text-content truncate">
                    {iv.title}
                  </div>
                  <div className="text-xs text-muted font-medium truncate mt-0.5">
                    {iv.assignedTo} — <span className="capitalize">{(iv.interventionType ?? '').replace(/_/g, ' ')}</span>
                  </div>
                  {iv.date && (
                    <div className="text-xs text-faint mt-1 line-clamp-1">
                      {iv.date}
                    </div>
                  )}
                </div>
                <span
                  className={`text-[11px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider flex-shrink-0 whitespace-nowrap ${
                    iv.status === 'completed'
                      ? 'bg-primary-soft text-primary-strong border border-primary/25'
                      : iv.status === 'in_progress'
                      ? 'bg-sky-50 text-sky-700 border border-sky-200/60'
                      : 'bg-subtle text-content border border-line/60'
                  }`}
                >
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

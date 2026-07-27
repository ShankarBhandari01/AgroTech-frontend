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

  const activeAlerts = alertsReport?.activeAlerts?.filter(
    (a: any) => a.status === "active" || a.status === "acknowledged"
  ) || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
      {/* Active Alerts Column */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-rose-50 border border-rose-200/60 rounded-lg text-rose-700">
              <Bell className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Active Alerts</h2>
          </div>
          <Link
            href="/dashboard/alerts"
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 transition"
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
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Current Interventions</h2>
          </div>
          <Link
            href="/dashboard/reports"
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 transition"
          >
            View all reports <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="space-y-2.5">
          {interventions?.currentInterventions?.map((iv: any) => (
            <div
              key={iv.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] hover:shadow-[0_4px_12px_0_rgba(0,0,0,0.06)] hover:-translate-y-[1px] transition-all"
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
                  <div className="font-bold text-xs md:text-sm text-slate-900 truncate">
                    {iv.worker_name}
                  </div>
                  <div className="text-xs text-slate-500 font-medium truncate mt-0.5">
                    {iv.region_name} — <span className="capitalize">{iv.type.replace(/_/g, ' ')}</span>
                  </div>
                  {iv.notes && (
                    <div className="text-xs text-slate-400 mt-1 line-clamp-1">
                      {iv.notes}
                    </div>
                  )}
                </div>
                <span
                  className={`text-[11px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider flex-shrink-0 whitespace-nowrap ${
                    iv.status === 'completed'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                      : iv.status === 'in_progress'
                      ? 'bg-sky-50 text-sky-700 border border-sky-200/60'
                      : 'bg-slate-100 text-slate-700 border border-slate-200/60'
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

import { getActiveAlerts } from '@/lib/server/api';
import { AlertTriangle, ArrowRight, ShieldAlert } from 'lucide-react';
import Link from 'next/link';

export default async function DashboardCriticalAlerts() {
  // Shared (and shape-normalised) with the alerts section — one fetch per request. Reading
  // `.activeAlerts` off what is actually a flat array is why this banner never rendered.
  const alertsList = await getActiveAlerts();

  const criticalAlerts = alertsList.filter(
    (a: any) => a.level === "critical" && a.status === "active"
  );

  if (criticalAlerts.length === 0) return null;

  const topAlert = criticalAlerts[0];

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-rose-900 via-rose-800 to-red-900 text-white p-4 md:p-5 shadow-lg border border-rose-700/60 transition-all hover:shadow-xl">
      {/* Background Subtle Pattern */}
      <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-rose-500/20 via-transparent to-transparent pointer-events-none" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
        <div className="flex items-start md:items-center gap-3.5 flex-1 min-w-0">
          <div className="w-11 h-11 bg-rose-500/30 border border-rose-400/40 rounded-xl flex items-center justify-center flex-shrink-0 shadow-inner">
            <ShieldAlert className="w-6 h-6 text-rose-200 animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-500 text-white border border-rose-400/60 shadow-2xs">
                CRITICAL WARNING
              </span>
              <span className="text-xs text-rose-200/80 font-medium">
                {criticalAlerts.length} Active High-Priority Emergency{criticalAlerts.length > 1 ? 's' : ''}
              </span>
            </div>
            <h3 className="font-bold text-sm md:text-base text-white truncate">
              {topAlert.title} — <span className="font-normal text-rose-200">{topAlert.region_name}</span>
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-4 border-t md:border-t-0 border-rose-700/60 pt-3 md:pt-0 flex-shrink-0 justify-between md:justify-end">
          <div className="text-left md:text-right">
            <div className="text-xl md:text-2xl font-black font-mono tracking-tight text-white">
              {topAlert.affected_farmers?.toLocaleString() ?? 0}
            </div>
            <div className="text-[11px] text-rose-200/80 font-medium">farmers requiring emergency intervention</div>
          </div>
          <Link
            href="/dashboard/alerts"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-surface text-rose-950 font-bold text-xs rounded-xl shadow-md hover:bg-rose-50 transition-all active:scale-95 whitespace-nowrap"
          >
            Review Alert <ArrowRight className="w-3.5 h-3.5 text-rose-800" />
          </Link>
        </div>
      </div>
    </div>
  );
}

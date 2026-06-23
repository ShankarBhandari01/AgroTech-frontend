'use client';
import { DashboardStats } from '@/types';
import { AlertTriangle } from 'lucide-react';


type Props = {
  data: DashboardStats;
  loading: boolean;
  error: Error | null;
};
export default function DashboardCriticalBanner({
  data,
  loading,
  error,
}: Props<any>) {
  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error</div>;
  if (data) {
    console.log(JSON.stringify(data))
  }

  const criticalAlert = data?.criticalAlerts?.[0];
  if (!criticalAlert) return null;

  return (
    <div className="bg-red-600 text-white rounded-lg md:rounded-xl p-3 md:p-4 flex flex-col md:flex-row md:items-center gap-3 md:gap-4 shadow-lg">
      <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center flex-shrink-0">
        <AlertTriangle className="w-5 h-5 animate-pulse" />
      </div>

      <div className="flex-1">
        <div className="font-bold text-sm uppercase tracking-wide mb-0.5">
          ⚠ Critical Alert Active
        </div>

        <div className="text-red-100 text-xs md:text-sm truncate">
          {criticalAlert.title} — {criticalAlert.region_name}
        </div>
      </div>

      <div className="text-right flex-shrink-0">
        <div className="text-xl md:text-2xl font-bold">
          {criticalAlert.affected_farmers.toLocaleString()}
        </div>
        <div className="text-red-200 text-xs">farmers at risk</div>
      </div>
    </div>
  );
}
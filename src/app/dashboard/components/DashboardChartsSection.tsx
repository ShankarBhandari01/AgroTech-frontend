'use client';

import dynamic from 'next/dynamic';
import { ShimmerChart } from '@/components/ui/ShimmerLoader';
import { DashboardStatsReports } from '@/types';

// Recharts is ~100KB gzipped and the charts only render client-side (ResponsiveContainer needs a real
// width). Defer the whole implementation so it stays out of the dashboard's first-paint bundle and
// streams in behind a shimmer instead of blocking initial render.
const DashboardChartsSectionImpl = dynamic(() => import('./DashboardChartsSectionImpl'), {
  ssr: false,
  loading: () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <ShimmerChart />
      <ShimmerChart />
    </div>
  ),
});

export default function DashboardChartsSection({ dashboardStats }: { dashboardStats: DashboardStatsReports }) {
  return <DashboardChartsSectionImpl dashboardStats={dashboardStats} />;
}

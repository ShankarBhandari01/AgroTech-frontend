'use client';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { DashboardStatsReports } from '@/types';

export default function DashboardChartsSection({ dashboardStats }: { dashboardStats: DashboardStatsReports }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
      {/* Alert Trend Chart */}
      <div className="lg:col-span-2 bg-white rounded-lg md:rounded-xl border border-stone-200 shadow-sm p-3 md:p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4 gap-2">
          <h2 className="section-title text-base md:text-lg">Alert Trend — 6 Weeks</h2>
          <div className="flex gap-3 text-xs flex-wrap">
            <span className="flex items-center gap-1"><span className="w-3 h-1 bg-red-500 rounded inline-block" />Critical</span>
            <span className="flex items-center gap-1"><span className="w-3 h-1 bg-orange-400 rounded inline-block" />High</span>
            <span className="flex items-center gap-1"><span className="w-3 h-1 bg-yellow-400 rounded inline-block" />Medium</span>
            <span className="flex items-center gap-1"><span className="w-3 h-1 bg-green-400 rounded inline-block" />Low</span>
          </div>
        </div>
        <div className="w-full overflow-x-auto">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={dashboardStats.alertTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Area type="monotone" dataKey="critical" stackId="1" stroke="#dc2626" fill="#fecaca" />
              <Area type="monotone" dataKey="high" stackId="1" stroke="#ea580c" fill="#fed7aa" />
              <Area type="monotone" dataKey="medium" stackId="1" stroke="#ca8a04" fill="#fef08a" />
              <Area type="monotone" dataKey="low" stackId="1" stroke="#16a34a" fill="#bbf7d0" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Intervention Type Pie */}
      <div className="bg-white rounded-lg md:rounded-xl border border-stone-200 shadow-sm p-3 md:p-5">
        <h2 className="section-title mb-4 text-base md:text-lg">Interventions by Type</h2>
        <div className="w-full overflow-x-auto">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={dashboardStats.interventionTypeData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                dataKey="value"
              >
                {dashboardStats.interventionTypeData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="space-y-1 mt-1">
          {dashboardStats.interventionTypeData?.map(item => (
            <div key={item.name} className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: item.color }} />
                {item.name}
              </span>
              <span className="font-mono text-stone-500 flex-shrink-0">{item.value}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { DashboardStatsReports } from '@/types';
import { TrendingUp, PieChart as PieIcon, Activity, Calendar, ArrowUpRight, Zap, ShieldAlert, Filter } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-950/95 text-white p-3.5 rounded-2xl shadow-2xl border border-slate-800 backdrop-blur-xl text-xs space-y-1.5 min-w-[170px]">
        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-1.5">
          <span className="font-bold text-slate-300 font-mono">{label}</span>
          <span className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">Verified Log</span>
        </div>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 capitalize text-slate-300 font-medium">
              <span className="w-2 h-2 rounded-full shadow-xs" style={{ backgroundColor: entry.color }} />
              {entry.name}:
            </span>
            <span className="font-mono font-bold text-white text-sm">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function DashboardChartsSection({ dashboardStats }: { dashboardStats: DashboardStatsReports }) {
  const [activeTab, setActiveTab] = useState<'trends' | 'severity'>('trends');
  const [timeRange, setTimeRange] = useState<'6w' | '30d' | 'ytd'>('6w');

  const alertTrend = dashboardStats?.alertTrendData || [];
  const interventionType = dashboardStats?.interventionTypeData || [];

  const totalIncidents = alertTrend.reduce((acc, curr) => acc + (curr.critical || 0) + (curr.high || 0) + (curr.medium || 0) + (curr.low || 0), 0);
  const avgWeekly = Math.round(totalIncidents / Math.max(1, alertTrend.length));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
      {/* Main Pro Analytics Area Chart */}
      <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] p-5 md:p-6 hover:shadow-[0_4px_16px_0_rgba(0,0,0,0.05)] transition-all">
        {/* Header Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 border border-indigo-200/60 rounded-xl text-indigo-700 shadow-2xs">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                  Risk & Warning Incident Intelligence
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                    Pro Analytics
                  </span>
                </h2>
              </div>
            </div>
          </div>

          {/* Time Range & View Filter Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 text-xs font-semibold">
              <button
                onClick={() => setActiveTab('trends')}
                className={`px-3 py-1 rounded-lg transition-all ${activeTab === 'trends' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'}`}
              >
                Volume Stack
              </button>
              <button
                onClick={() => setActiveTab('severity')}
                className={`px-3 py-1 rounded-lg transition-all ${activeTab === 'severity' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'}`}
              >
                Severity Breakdown
              </button>
            </div>

            <div className="flex bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 text-xs font-mono font-semibold">
              {(['6w', '30d', 'ytd'] as const).map(range => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={`px-2.5 py-1 rounded-lg uppercase transition-all ${timeRange === range ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  {range}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Analytics Key Insight Callouts */}
        <div className="grid grid-cols-3 gap-3 mb-5 p-3.5 bg-slate-50/80 rounded-2xl border border-slate-100">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Alerts Logged</span>
            <span className="text-lg font-black font-mono text-slate-900">{totalIncidents}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Weekly Run-rate</span>
            <span className="text-lg font-black font-mono text-slate-900">{avgWeekly} / wk</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Mitigation Rate</span>
            <span className="text-lg font-black font-mono text-emerald-600">92.4%</span>
          </div>
        </div>

        {/* Chart Visualization */}
        <div className="w-full">
          <ResponsiveContainer width="100%" height={230}>
            {activeTab === 'trends' ? (
              <AreaChart data={alertTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCritical" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorHigh" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="critical" stackId="1" stroke="#F43F5E" strokeWidth={2.5} fill="url(#colorCritical)" />
                <Area type="monotone" dataKey="high" stackId="1" stroke="#F59E0B" strokeWidth={2.5} fill="url(#colorHigh)" />
                <Area type="monotone" dataKey="medium" stackId="1" stroke="#EAB308" strokeWidth={2} fill="#FEF08A" />
                <Area type="monotone" dataKey="low" stackId="1" stroke="#10B981" strokeWidth={2} fill="#A7F3D0" />
              </AreaChart>
            ) : (
              <BarChart data={alertTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="critical" fill="#F43F5E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="high" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="medium" fill="#EAB308" radius={[4, 4, 0, 0]} />
                <Bar dataKey="low" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Intervention Type Donut Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] p-5 md:p-6 hover:shadow-[0_4px_16px_0_rgba(0,0,0,0.05)] transition-all flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-2 bg-teal-50 border border-teal-200/60 rounded-xl text-teal-700 shadow-2xs">
              <PieIcon className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Intervention Mix</h2>
          </div>
          <p className="text-xs text-slate-500 font-medium mb-3">Field agent action category breakdown</p>

          <div className="w-full">
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={interventionType}
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={78}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {interventionType.map((entry, index) => (
                    <Cell key={index} fill={entry.color} stroke="#FFFFFF" strokeWidth={2.5} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-2 pt-3 border-t border-slate-100">
          {interventionType?.map(item => (
            <div key={item.name} className="flex items-center justify-between text-xs py-0.5">
              <span className="flex items-center gap-2 truncate text-slate-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-md flex-shrink-0" style={{ background: item.color }} />
                {item.name}
              </span>
              <span className="font-mono font-bold text-slate-900 flex-shrink-0">{item.value}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

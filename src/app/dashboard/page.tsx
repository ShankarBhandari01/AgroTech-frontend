'use client';
import StatsCard from '@/components/StatsCard';
import AlertCard from '@/components/AlertCard';
import WeatherWidget from '@/components/WeatherWidget';
import { regions } from '@/lib/data';
import { AlertTriangle, Users, MapPin, Zap, Clock, CheckCircle, TrendingDown, Leaf } from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, BarChart, Bar
} from 'recharts';
import { useDashboardData } from '@/hooks/useDashboardData';

import { ShimmerCard, ShimmerChart, ShimmerTable } from '@/components/ui/ShimmerLoader';

export default function DashboardPage() {
  const dashboard = useDashboardData('south-uk');

  const dashboardStats = dashboard.stats.data

  if (dashboard.isLoading) {
    return (
      <div className="p-3 md:p-6 space-y-4 md:space-y-6 bg-stone-50 min-h-screen">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4">
          <ShimmerCard />
          <ShimmerCard />
          <ShimmerCard />
          <ShimmerCard />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          <div className="lg:col-span-2"><ShimmerChart /></div>
          <div><ShimmerChart /></div>
        </div>
      </div>
    );
  }
  if (dashboard.hasAnyError) {
    return;
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="p-3 md:p-6 space-y-4 md:space-y-6">
        {/* Critical banner */}
        {
          dashboard.alerts.data!.critical.length > 0 && (
            <div className="bg-red-600 text-white rounded-lg md:rounded-xl p-3 md:p-4 flex flex-col md:flex-row md:items-center gap-3 md:gap-4 shadow-lg">
              <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 animate-pulse" />
              </div>
              <div className="flex-1">
                <div className="font-bold text-sm uppercase tracking-wide mb-0.5">⚠ Critical Alert Active</div>
                <div className="text-red-100 text-xs md:text-sm truncate">{dashboard.alerts.data!.critical[0].title} — {dashboard.alerts.data!.critical[0].region_name}</div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-xl md:text-2xl font-bold">{dashboard.alerts.data!.critical[0].affected_farmers.toLocaleString()}</div>
                <div className="text-red-200 text-xs">farmers at risk</div>
              </div>
            </div>
          )
        }

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4">
          <StatsCard
            title="Active Alerts"
            value={dashboardStats?.dashboardStats?.total_alerts ?? 0}
            subtitle={`${dashboardStats?.dashboardStats.critical_alerts} critical`}
            icon={<AlertTriangle className="w-5 h-5 text-red-600" />}
            variant="critical"
            trend={{ value: 2, label: 'vs last week' }}
          />
          <StatsCard
            title="Farmers at Risk"
            value={dashboardStats!.dashboardStats.farmers_at_risk?.toLocaleString()}
            subtitle="across 6 regions"
            icon={<Users className="w-5 h-5 text-orange-600" />}
            variant="warning"
          />
          <StatsCard
            title="Hectares Affected"
            value={`${(dashboardStats!.dashboardStats.hectares_at_risk / 1000).toFixed(1)}k`}
            subtitle="under monitoring"
            icon={<MapPin className="w-5 h-5 text-stone-500" />}
          />
          <StatsCard
            title="Active Interventions"
            value={dashboardStats!.dashboardStats.active_interventions}
            subtitle={`${dashboardStats?.dashboardStats.alerts_resolved_this_week} resolved this week`}
            icon={<Zap className="w-5 h-5 text-green-600" />}
            variant="success"
            trend={{ value: -1, label: 'vs last week' }}
          />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 md:gap-4">
          <StatsCard
            title="Avg Response Time"
            value={`${dashboardStats?.dashboardStats?.avg_response_time_hours}h`}
            subtitle="from alert to intervention"
            icon={<Clock className="w-5 h-5 text-blue-500" />}
          />
          <StatsCard
            title="Alerts Resolved"
            value={dashboardStats!.dashboardStats?.alerts_resolved_this_week}
            subtitle="this week"
            icon={<CheckCircle className="w-5 h-5 text-green-600" />}
            variant="success"
          />
          <StatsCard
            title="Yield Forecast"
            value="58%"
            subtitle="of expected — below average"
            icon={<TrendingDown className="w-5 h-5 text-orange-500" />}
            variant="warning"
          />
        </div>

        {/* Main 2-col layout */}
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
                <AreaChart data={dashboardStats!.alertTrendData}>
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
                    data={dashboardStats?.interventionTypeData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    dataKey="value"
                  >
                    {dashboardStats?.interventionTypeData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1 mt-1">
              {dashboardStats?.interventionTypeData?.map(item => (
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

        {/* Alerts + Interventions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
          <div>
            <div className="flex items-center justify-between mb-3 gap-2">
              <h2 className="section-title text-base md:text-lg truncate">Active Alerts</h2>
              <a href="/alerts" className="text-xs md:text-sm text-forest-600 hover:text-forest-700 font-medium flex-shrink-0">View all →</a>
            </div>
            <div className="space-y-2 md:space-y-3">
              {dashboard.alerts.data?.active.slice(0, 3).map(alert => (
                <AlertCard key={alert.id} alert={alert} compact />
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3 gap-2">
              <h2 className="section-title text-base md:text-lg truncate">Current Interventions</h2>
              <a href="/reports" className="text-xs md:text-sm text-forest-600 hover:text-forest-700 font-medium flex-shrink-0">View all →</a>
            </div>
            <div className="space-y-2 md:space-y-3">
              {dashboard.currentIntervention.data?.currentInterventions.map(iv => (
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

        {/* Crop Health */}
        <div>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-3 gap-2">
            <h2 className="section-title text-base md:text-lg">Crop Health by Region</h2>
            <span className="text-xs text-stone-400">NDVI + Field Reports · Updated today</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
            {dashboard.cropHealth.data?.cropHealth?.map(ch => {
              const region = regions.find(r => r.id === ch.region_id);
              const ndviColor = ch.ndvi_score > 0.65 ? 'text-green-600' : ch.ndvi_score > 0.45 ? 'text-yellow-600' : 'text-red-600';
              return (
                <div key={ch.region_id} className="bg-white rounded-lg md:rounded-xl border border-stone-200 p-3 md:p-4">
                  <div className="flex items-start justify-between mb-3 gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-stone-800 truncate">{region?.name}</div>
                      <div className="text-xs text-stone-400 capitalize truncate">{ch.crop} · {ch.stage.replace(/_/g, ' ')}</div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Leaf className={`w-4 h-4 ${ndviColor}`} />
                      <span className={`text-sm font-bold font-mono ${ndviColor}`}>{ch.ndvi_score.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-xs text-stone-500 mb-0.5">
                        <span>Pest Pressure</span><span>{ch.pest_pressure}%</span>
                      </div>
                      <div className="h-1.5 bg-stone-100 rounded-full">
                        <div className="h-full bg-red-400 rounded-full" style={{ width: `${ch.pest_pressure}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-stone-500 mb-0.5">
                        <span>Disease Incidence</span><span>{ch.disease_incidence}%</span>
                      </div>
                      <div className="h-1.5 bg-stone-100 rounded-full">
                        <div className="h-full bg-purple-400 rounded-full" style={{ width: `${ch.disease_incidence}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-stone-500 mb-0.5">
                        <span>Yield Forecast</span><span className="font-semibold">{ch.yield_forecast_pct}%</span>
                      </div>
                      <div className="h-1.5 bg-stone-100 rounded-full">
                        <div className={`h-full rounded-full ${ch.yield_forecast_pct >= 75 ? 'bg-green-500' : ch.yield_forecast_pct >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                          style={{ width: `${ch.yield_forecast_pct}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Weather Grid */}
        <div>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-3 gap-2">
            <h2 className="section-title text-base md:text-lg">Weather Conditions — Today</h2>
            <span className="text-xs text-stone-400">All 6 monitoring regions</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
            {dashboard.weather.data?.weather.map(wd => (
              <WeatherWidget key={wd.region_id} data={wd} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

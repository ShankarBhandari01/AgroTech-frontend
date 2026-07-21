import { getServerDashboardApi } from '@/lib/server/api';

import { Leaf } from 'lucide-react';

export default async function DashboardCropHealthSection() {
  const api = await getServerDashboardApi();
  let cropHealthData, regionsResponse;
  try {
    cropHealthData = await api.getCropHealth();
    regionsResponse = await api.getRegions();
  } catch (e) {
    return null;
  }
  const regions = Array.isArray(regionsResponse) ? regionsResponse : [];

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-3 gap-2">
        <h2 className="section-title text-base md:text-lg">Crop Health by Region</h2>
        <span className="text-xs text-stone-400">NDVI + Field Reports · Updated today</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {cropHealthData?.cropHealth?.map(ch => {
          const region = regions.find((r: any) => r.id === ch.region_id);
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
  );
}

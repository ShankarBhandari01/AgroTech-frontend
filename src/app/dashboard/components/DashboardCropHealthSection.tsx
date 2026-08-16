import { getServerDashboardApi } from '@/lib/server/api';
import { Leaf, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

export default async function DashboardCropHealthSection() {
  const api = await getServerDashboardApi();
  let cropHealthData, regionsResponse;
  try {
    // In parallel: these two are independent, and awaiting them in sequence made the section as
    // slow as both round-trips added together.
    [cropHealthData, regionsResponse] = await Promise.all([
      api.getCropHealth(),
      api.getRegions(),
    ]);
  } catch (e) {
    return null;
  }
  const regions = Array.isArray(regionsResponse) ? regionsResponse : [];

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-primary-soft border border-primary/25 rounded-lg text-primary-strong">
            <Leaf className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-content tracking-tight">Crop Health by Region</h2>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-faint font-medium">Sentinel-2 STAC · Real-Time Optical Vigor</span>
          <Link
            href="/dashboard/crop-health"
            className="text-xs font-semibold text-primary-strong hover:text-primary-strong flex items-center gap-1 transition"
          >
            Detailed Hub <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {cropHealthData?.cropHealth?.map((ch: any) => {
          const region = regions.find((r: any) => r.id === ch.region_id);
          const ndviColor = ch.ndvi_score > 0.65 ? 'text-primary-strong bg-primary-soft border-primary/25' : ch.ndvi_score > 0.45 ? 'text-amber-800 bg-amber-50 border-amber-200/60' : 'text-rose-700 bg-rose-50 border-rose-200/60';
          const ndviBarColor = ch.ndvi_score > 0.65 ? 'bg-emerald-500' : ch.ndvi_score > 0.45 ? 'bg-amber-500' : 'bg-rose-500';

          return (
            <div
              key={ch.region_id}
              className="bg-surface rounded-2xl border border-line/80 p-4 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] hover:shadow-[0_4px_12px_0_rgba(0,0,0,0.06)] hover:-translate-y-[1px] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-3 gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-content truncate">{region?.name || ch.region_name || 'Regional Cluster'}</h3>
                    <p className="text-xs text-muted font-medium capitalize truncate mt-0.5">
                      {ch.crop} · <span className="text-faint">{ch.stage.replace(/_/g, ' ')}</span>
                    </p>
                  </div>
                  <div className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold flex-shrink-0 ${ndviColor}`}>
                    <Leaf className="w-3.5 h-3.5" />
                    <span>{ch.ndvi_score.toFixed(2)} NDVI</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <div className="flex justify-between text-xs text-muted font-medium mb-1">
                      <span>Pest Pressure</span>
                      <span className="font-mono text-content">{ch.pest_pressure}%</span>
                    </div>
                    <div className="h-1.5 bg-subtle rounded-full overflow-hidden">
                      <div className="h-full bg-rose-500 rounded-full transition-all duration-500" style={{ width: `${ch.pest_pressure}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-muted font-medium mb-1">
                      <span>Disease Incidence</span>
                      <span className="font-mono text-content">{ch.disease_incidence}%</span>
                    </div>
                    <div className="h-1.5 bg-subtle rounded-full overflow-hidden">
                      <div className="h-full bg-purple-500 rounded-full transition-all duration-500" style={{ width: `${ch.disease_incidence}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-muted font-medium mb-1">
                      <span>Yield Forecast</span>
                      <span className="font-mono font-bold text-content">{ch.yield_forecast_pct}%</span>
                    </div>
                    <div className="h-1.5 bg-subtle rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          ch.yield_forecast_pct >= 75 ? 'bg-emerald-500' : ch.yield_forecast_pct >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${ch.yield_forecast_pct}%` }}
                      />
                    </div>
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

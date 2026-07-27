import { WeatherData } from '@/types';
import { Droplets, Wind, Thermometer, Sun, ExternalLink } from 'lucide-react';

interface WeatherWidgetProps {
  data: WeatherData | any;
  regionNameOverride?: string;
  onClick?: () => void;
}

function RiskProgressBar({ value, label, highIsBad = true }: { value: number; label: string; highIsBad?: boolean }) {
  const isHigh = value > 0.6;
  const isMed = value > 0.3;
  const color = highIsBad
    ? isHigh
      ? 'bg-rose-500'
      : isMed
      ? 'bg-amber-500'
      : 'bg-emerald-500'
    : 'bg-emerald-500';

  return (
    <div>
      <div className="flex justify-between text-xs text-slate-500 font-medium mb-1">
        <span>{label}</span>
        <span className="font-mono text-slate-700 font-bold">{Math.round(value * 100)}%</span>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.min(100, Math.max(5, value * 100))}%` }} />
      </div>
    </div>
  );
}

export default function WeatherWidget({ data, regionNameOverride, onClick }: WeatherWidgetProps) {
  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] hover:shadow-[0_6px_16px_0_rgba(0,0,0,0.08)] hover:border-slate-300 hover:-translate-y-[1.5px] transition-all flex flex-col justify-between cursor-pointer group"
    >
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-slate-900 text-sm truncate group-hover:text-sky-600 transition-colors">
            {regionNameOverride ?? data.region_name ?? data.region_id}
          </h3>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200/60 uppercase">
            Live Open-Meteo
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-3 bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
          <div className="flex items-center gap-2 text-xs text-slate-600 truncate">
            <div className="p-1 bg-amber-100/70 rounded-md text-amber-600">
              <Thermometer className="w-3.5 h-3.5 flex-shrink-0" />
            </div>
            <span className="font-mono font-medium truncate">{data.temperature_min}–{data.temperature_max}°C</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600 truncate">
            <div className="p-1 bg-sky-100/70 rounded-md text-sky-600">
              <Droplets className="w-3.5 h-3.5 flex-shrink-0" />
            </div>
            <span className="font-mono font-medium truncate">{data.rainfall_mm} mm</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600 truncate">
            <div className="p-1 bg-slate-200/70 rounded-md text-slate-600">
              <Wind className="w-3.5 h-3.5 flex-shrink-0" />
            </div>
            <span className="font-mono font-medium truncate">{data.wind_speed_kmh} km/h</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600 truncate">
            <div className="p-1 bg-yellow-100/70 rounded-md text-yellow-600">
              <Sun className="w-3.5 h-3.5 flex-shrink-0" />
            </div>
            <span className="font-mono font-medium truncate">{data.humidity_pct}% RH</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <RiskProgressBar label="Drought Stress Index" value={data.drought_index ?? 0.2} />
          <RiskProgressBar label="Flash Flood Risk" value={data.flood_risk ?? 0.1} />
        </div>
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-sky-600 font-semibold group-hover:text-sky-700">
        <span>Launch Detailed Analytics</span>
        <ExternalLink className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
      </div>
    </div>
  );
}

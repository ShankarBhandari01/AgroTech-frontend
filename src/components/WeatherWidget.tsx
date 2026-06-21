import { WeatherData } from '@/types';
import { regions } from '@/lib/data';
import { Droplets, Wind, Thermometer, Sun } from 'lucide-react';

interface WeatherWidgetProps {
  data: WeatherData;
}

function DroughtBar({ value }: { value: number }) {
  const color = value > 0.7 ? 'bg-red-500' : value > 0.4 ? 'bg-orange-400' : 'bg-green-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-stone-100 rounded-full">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value * 100}%` }} />
      </div>
      <span className="text-xs font-mono text-stone-500 flex-shrink-0">{Math.round(value * 100)}%</span>
    </div>
  );
}

export default function WeatherWidget({ data }: WeatherWidgetProps) {
  const region = regions.find(r => r.id === data.region_id);

  return (
    <div className="bg-white rounded-lg md:rounded-xl border border-stone-200 p-3 md:p-4 hover:shadow-sm transition-shadow">
      <div className="font-semibold text-stone-700 text-xs md:text-sm mb-2 md:mb-3 truncate">{region?.name ?? data.region_id}</div>

      <div className="grid grid-cols-2 gap-1.5 md:gap-2 mb-2 md:mb-3">
        <div className="flex items-center gap-1.5 text-xs text-stone-500 truncate">
          <Thermometer className="w-3.5 h-3.5 text-orange-400 flex-shrink-0" />
          <span className="truncate">{data.temperature_min}–{data.temperature_max}°C</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-stone-500 truncate">
          <Droplets className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
          <span className="truncate">{data.rainfall_mm}mm</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-stone-500 truncate">
          <Wind className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
          <span className="truncate">{data.wind_speed_kmh} km/h</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-stone-500 truncate">
          <Sun className="w-3.5 h-3.5 text-yellow-400 flex-shrink-0" />
          <span className="truncate">{data.humidity_pct}% RH</span>
        </div>
      </div>

      <div className="space-y-1 md:space-y-1.5">
        <div>
          <div className="text-xs text-stone-500 mb-0.5">Drought Index</div>
          <DroughtBar value={data.drought_index} />
        </div>
        <div>
          <div className="text-xs text-stone-500 mb-0.5">Flood Risk</div>
          <DroughtBar value={data.flood_risk} />
        </div>
      </div>
    </div>
  );
}

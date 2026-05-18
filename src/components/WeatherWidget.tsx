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
      <span className="text-xs font-mono text-stone-500">{Math.round(value * 100)}%</span>
    </div>
  );
}

export default function WeatherWidget({ data }: WeatherWidgetProps) {
  const region = regions.find(r => r.id === data.region_id);

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4 hover:shadow-sm transition-shadow">
      <div className="font-semibold text-stone-700 text-sm mb-3">{region?.name ?? data.region_id}</div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="flex items-center gap-1.5 text-xs text-stone-500">
          <Thermometer className="w-3.5 h-3.5 text-orange-400" />
          <span>{data.temperature_min}–{data.temperature_max}°C</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-stone-500">
          <Droplets className="w-3.5 h-3.5 text-blue-400" />
          <span>{data.rainfall_mm}mm rainfall</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-stone-500">
          <Wind className="w-3.5 h-3.5 text-stone-400" />
          <span>{data.wind_speed_kmh} km/h</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-stone-500">
          <Sun className="w-3.5 h-3.5 text-yellow-400" />
          <span>{data.humidity_pct}% RH</span>
        </div>
      </div>

      <div className="space-y-1.5">
        <div>
          <div className="flex justify-between text-xs mb-0.5">
            <span className="text-stone-500">Drought Index</span>
          </div>
          <DroughtBar value={data.drought_index} />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-0.5">
            <span className="text-stone-500">Flood Risk</span>
          </div>
          <DroughtBar value={data.flood_risk} />
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import Header from '@/components/Header';
import { regions, alerts } from '@/lib/data';
import { Alert, AlertLevel } from '@/types';
import { MapPin, Info } from 'lucide-react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { ShimmerChart } from '@/components/ui/ShimmerLoader';

const levelColors: Record<AlertLevel, string> = {
  critical: '#dc2626',
  high: '#ea580c',
  medium: '#ca8a04',
  low: '#16a34a',
};

const levelBg: Record<AlertLevel, string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-yellow-500',
  low: 'bg-green-500',
};

export default function MapPage() {
  const [selected, setSelected] = useState<string | null>(null);
  const dashboard = useDashboardData('south-uk');

  if (dashboard.isLoading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 bg-stone-50 min-h-screen">
        <ShimmerChart />
      </div>
    );
  }

  if (dashboard.hasAnyError) {
    return;
  }
  const weatherData = dashboard.weather.data?.weather
  const cropHealth = dashboard.cropHealth.data?.cropHealth



  const regionAlerts = regions.map(r => {
    const regionAlertList = alerts.filter(a => a.region_id === r.id);
    const topAlert: Alert | undefined = regionAlertList.sort((a, b) => b.risk_score - a.risk_score)[0];

    const weather = weatherData!.find(w => w.region_id === r.id);
    const health = cropHealth!.find(c => c.region_id === r.id);

    return { region: r, topAlert, weather, health, alertCount: regionAlertList.length };
  });

  const selectedData = selected ? regionAlerts.find(d => d.region.id === selected) : null;

  // Simplified SVG map of East Africa 
  const mapPositions: Record<string, { x: number; y: number }> = {
    r5: { x: 310, y: 80 },   // Northern
    r2: { x: 155, y: 195 },  // Western
    r6: { x: 175, y: 235 },  // Lake Basin
    r1: { x: 255, y: 215 },  // Rift Valley
    r3: { x: 310, y: 290 },  // Central
    r4: { x: 330, y: 390 },  // Coastal
  };

  return (
    <div className="min-h-screen bg-stone-50">

      <div className="p-6 flex gap-6 h-[calc(100vh-73px)]">
        {/* Map */}
        <div className="flex-1 bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden relative">
          <div className="absolute top-4 left-4 z-10">
            <div className="bg-white/90 backdrop-blur rounded-lg p-3 border border-stone-200 shadow-sm">
              <div className="text-xs font-bold text-stone-600 mb-2 uppercase tracking-wide">Alert Level</div>
              {(['critical', 'high', 'medium', 'low'] as AlertLevel[]).map(level => (
                <div key={level} className="flex items-center gap-2 text-xs text-stone-600 mb-1">
                  <div className={`w-3 h-3 rounded-full ${levelBg[level]}`} />
                  <span className="capitalize">{level}</span>
                </div>
              ))}
              <div className="flex items-center gap-2 text-xs text-stone-400 mt-2 pt-2 border-t">
                <div className="w-3 h-3 rounded-full bg-stone-300" />
                <span>No alerts</span>
              </div>
            </div>
          </div>

          <svg viewBox="0 0 500 500" className="w-full h-full">
            {/* Background land mass (simplified Kenya outline) */}
            <path
              d="M 100 100 L 180 60 L 280 50 L 380 80 L 420 150 L 440 250 L 410 350 L 360 430 L 290 470 L 200 450 L 130 380 L 100 280 L 80 200 Z"
              fill="#f0f4ed"
              stroke="#d4dcd0"
              strokeWidth="2"
            />
            {/* Grid lines */}
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#e7ede3" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="500" height="500" fill="url(#grid)" opacity="0.4" />

            {/* Lake Victoria schematic */}
            <ellipse cx="130" cy="260" rx="50" ry="40" fill="#bfdbfe" opacity="0.5" />
            <text x="130" y="263" textAnchor="middle" fontSize="9" fill="#3b82f6" fontFamily="serif">Lake Victoria</text>

            {/* Region markers */}
            {regionAlerts.map(({ region, topAlert, alertCount }) => {
              const pos = mapPositions[region.id];
              if (!pos) return null;
              const level = topAlert?.level;
              const color = level ? levelColors[level] : '#a8a29e';
              const isSelected = selected === region.id;
              const size = alertCount > 0 ? 14 + alertCount * 2 : 10;

              return (
                <g key={region.id} onClick={() => setSelected(isSelected ? null : region.id)} style={{ cursor: 'pointer' }}>
                  {/* Pulse ring for critical */}
                  {level === 'critical' && (
                    <circle cx={pos.x} cy={pos.y} r={size + 8} fill={color} opacity="0.2">
                      <animate attributeName="r" from={size} to={size + 14} dur="2s" repeatCount="indefinite" />
                      <animate attributeName="opacity" from="0.3" to="0" dur="2s" repeatCount="indefinite" />
                    </circle>
                  )}

                  {/* Selected ring */}
                  {isSelected && (
                    <circle cx={pos.x} cy={pos.y} r={size + 6} fill="none" stroke="#1c1917" strokeWidth="2" strokeDasharray="4 2" />
                  )}

                  {/* Main dot */}
                  <circle cx={pos.x} cy={pos.y} r={size} fill={color} opacity="0.85" />
                  <circle cx={pos.x} cy={pos.y} r={size} fill="none" stroke="white" strokeWidth="1.5" />

                  {/* Alert count badge */}
                  {alertCount > 0 && (
                    <text x={pos.x} y={pos.y + 4} textAnchor="middle" fontSize="10" fill="white" fontFamily="monospace" fontWeight="bold">
                      {alertCount}
                    </text>
                  )}

                  {/* Label */}
                  <text x={pos.x + size + 4} y={pos.y - 4} fontSize="10" fill="#292524" fontFamily="serif" fontWeight="600">
                    {region.name.split(' ')[0]}
                  </text>
                  <text x={pos.x + size + 4} y={pos.y + 8} fontSize="8" fill="#78716c" fontFamily="serif">
                    {region.district}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="absolute bottom-4 right-4 text-xs text-stone-400 flex items-center gap-1">
            <Info className="w-3 h-3" />
            Click a region to inspect
          </div>
        </div>

        {/* Right panel */}
        <div className="w-80 flex flex-col gap-4 overflow-y-auto">
          {selectedData ? (
            <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-bold text-stone-800 font-display">{selectedData.region.name}</h3>
                  <div className="text-sm text-stone-500">{selectedData.region.district} District</div>
                </div>
                <button onClick={() => setSelected(null)} className="text-stone-400 hover:text-stone-600 text-xl leading-none">×</button>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-stone-50 rounded-lg p-3">
                  <div className="text-xl font-bold text-stone-800">{selectedData.region.farmers_count.toLocaleString()}</div>
                  <div className="text-xs text-stone-500">Farmers</div>
                </div>
                <div className="bg-stone-50 rounded-lg p-3">
                  <div className="text-xl font-bold text-stone-800">{(selectedData.region.area_hectares / 1000).toFixed(0)}k</div>
                  <div className="text-xs text-stone-500">Hectares</div>
                </div>
              </div>

              {selectedData.topAlert && (
                <div className="mb-4">
                  <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Top Alert</div>
                  <div className={`rounded-lg p-3 border-l-4 ${selectedData.topAlert.level === 'critical' ? 'bg-red-50 border-red-500' :
                    selectedData.topAlert.level === 'high' ? 'bg-orange-50 border-orange-500' :
                      'bg-yellow-50 border-yellow-500'
                    }`}>
                    <div className="font-semibold text-sm text-stone-800 mb-1">{selectedData.topAlert.title}</div>
                    <div className="text-xs text-stone-500">{selectedData.topAlert.affected_farmers} farmers · {selectedData.topAlert.affected_hectares} ha</div>
                    <div className="mt-2 text-2xl font-bold font-mono text-stone-700">Risk: {selectedData.topAlert.risk_score}</div>
                  </div>
                </div>
              )}

              {selectedData.weather && (
                <div className="mb-4">
                  <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Weather Today</div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-stone-600">
                    <div>🌡 {selectedData.weather.temperature_min}–{selectedData.weather.temperature_max}°C</div>
                    <div>💧 {selectedData.weather.rainfall_mm}mm</div>
                    <div>🌬 {selectedData.weather.wind_speed_kmh} km/h</div>
                    <div>💦 {selectedData.weather.humidity_pct}% RH</div>
                  </div>
                  <div className="mt-2">
                    <div className="text-xs text-stone-400 mb-1">Drought Index: {Math.round(selectedData.weather.drought_index * 100)}%</div>
                    <div className="h-1.5 bg-stone-100 rounded-full">
                      <div
                        className={`h-full rounded-full ${selectedData.weather.drought_index > 0.7 ? 'bg-red-500' : selectedData.weather.drought_index > 0.4 ? 'bg-orange-400' : 'bg-green-500'}`}
                        style={{ width: `${selectedData.weather.drought_index * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedData.health && (
                <div>
                  <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Crop Health</div>
                  <div className="text-xs capitalize text-stone-500 mb-2">{selectedData.health.crop} · {selectedData.health.stage.replace(/_/g, ' ')}</div>
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-xs text-stone-500 mb-0.5"><span>NDVI</span><span>{selectedData.health.ndvi_score.toFixed(2)}</span></div>
                      <div className="h-1.5 bg-stone-100 rounded-full">
                        <div className="h-full bg-green-500 rounded-full" style={{ width: `${selectedData.health.ndvi_score * 100}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-stone-500 mb-0.5"><span>Yield Forecast</span><span>{selectedData.health.yield_forecast_pct}%</span></div>
                      <div className="h-1.5 bg-stone-100 rounded-full">
                        <div className={`h-full rounded-full ${selectedData.health.yield_forecast_pct >= 75 ? 'bg-green-500' : selectedData.health.yield_forecast_pct >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                          style={{ width: `${selectedData.health.yield_forecast_pct}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-5 text-center text-stone-400 text-sm">
              <MapPin className="w-8 h-8 mx-auto mb-2 opacity-30" />
              Select a region on the map to view detailed risk information
            </div>
          )}

          {/* All Regions List */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-4">
            <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-3">All Regions</div>
            <div className="space-y-2">
              {regionAlerts.map(({ region, topAlert, alertCount }) => (
                <button
                  key={region.id}
                  onClick={() => setSelected(region.id === selected ? null : region.id)}
                  className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition-colors ${selected === region.id ? 'bg-stone-100' : 'hover:bg-stone-50'
                    }`}
                >
                  <div className={`w-3 h-3 rounded-full flex-shrink-0 ${topAlert?.level === 'critical' ? 'bg-red-500' :
                    topAlert?.level === 'high' ? 'bg-orange-500' :
                      topAlert?.level === 'medium' ? 'bg-yellow-500' :
                        topAlert?.level === 'low' ? 'bg-green-500' :
                          'bg-stone-300'
                    }`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-stone-700">{region.name}</div>
                    <div className="text-xs text-stone-400">{region.farmers_count.toLocaleString()} farmers</div>
                  </div>
                  {alertCount > 0 && (
                    <span className="text-xs bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-mono">{alertCount}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

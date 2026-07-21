'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Alert, AlertLevel, Region, WeatherReport, CropHealthReport } from '@/types';
import { MapPin, Info } from 'lucide-react';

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

// Map lat/lng dynamically to SVG coordinates
function getSvgPos(lat: number, lng: number) {
  // Nigeria bounding box
  // Lng (X): 2.67 to 14.68 (span = 12.01)
  // Lat (Y): 4.27 to 13.89 (span = 9.62)
  // SVG bounds (X: 70-440, Y: 80-460)
  const x = 70 + ((lng - 2.67) / 12.01) * 370;
  const y = 80 + ((13.89 - lat) / 9.62) * 380;
  return { x, y };
}

interface NigeriaRiskMapProps {
  regions: Region[];
  alerts: Alert[];
  weather: WeatherReport[];
  cropHealth: CropHealthReport[];
}

export default function NigeriaRiskMap({ regions, alerts, weather, cropHealth }: NigeriaRiskMapProps) {
  const [selected, setSelected] = useState<string | null>(null);

  const getRealRegionId = (id: string) => id;

  const regionAlerts = regions.map(r => {
    const regionAlertList = alerts.filter(a => getRealRegionId(a.region_id) === r.id);
    const topAlert: Alert | undefined = regionAlertList.sort((a, b) => b.risk_score - a.risk_score)[0];
    const regionWeather = weather.find(w => getRealRegionId(w.region_id) === r.id);
    const health = cropHealth.find(c => getRealRegionId(c.region_id) === r.id);
    const lat = Number((r as any).coordinates?.lat ?? (r as any).latitude ?? 0);
    const lng = Number((r as any).coordinates?.lng ?? (r as any).longitude ?? 0);
    const mappedInfo = (lat && lng) ? getSvgPos(lat, lng) : { x: 250, y: 250 };
    
    return { 
      region: { ...r }, 
      topAlert, 
      weather: regionWeather, 
      health, 
      alertCount: regionAlertList.length,
      pos: { x: mappedInfo.x, y: mappedInfo.y }
    };
  });

  const selectedData = selected ? regionAlerts.find(d => d.region.id === selected) : null;

  return (
    <div className="flex gap-6 h-[calc(100vh-120px)] w-full">
      {/* Map Section */}
      <motion.div 
        layout
        className="flex-1 bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden relative"
      >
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
            <div className="text-xs text-stone-500 mt-2">
              Regions loaded: {regions.length}
            </div>
          </div>
        </div>

        <svg viewBox="0 0 500 500" className="w-full h-full">
          {/* Stylized Nigeria Outline */}
          <motion.path
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            d="M 120 180 L 160 120 L 260 80 L 360 110 L 420 180 L 440 280 L 410 380 L 360 420 L 290 460 L 200 450 L 120 400 L 70 320 Z"
            fill="#f4f7f4"
            stroke="#d1d9ce"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          
          {/* Grid lines */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#e7ede3" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="500" height="500" fill="url(#grid)" opacity="0.4" />

          {/* Region markers */}
          <AnimatePresence>
            {regionAlerts.map(({ region, topAlert, alertCount, pos }, i) => {
              const level = topAlert?.level;
              const color = level ? levelColors[level] : '#a8a29e';
              const isSelected = selected === region.id;
              const size = alertCount > 0 ? 14 + alertCount * 2 : 10;

              return (
                <motion.g 
                  key={region.id}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 + 0.5, type: "spring" }}
                  onClick={() => setSelected(isSelected ? null : region.id)} 
                  style={{ cursor: 'pointer' }}
                >
                  {/* Pulse ring for critical */}
                  {level === 'critical' && (
                    <circle cx={pos.x} cy={pos.y} r={size + 8} fill={color} opacity="0.2">
                      <animate attributeName="r" from={size} to={size + 14} dur="2s" repeatCount="indefinite" />
                      <animate attributeName="opacity" from="0.3" to="0" dur="2s" repeatCount="indefinite" />
                    </circle>
                  )}

                  {/* Selected ring */}
                  {isSelected && (
                    <motion.circle 
                      layoutId="selectedRing"
                      cx={pos.x} 
                      cy={pos.y} 
                      r={size + 6} 
                      fill="none" 
                      stroke="#1c1917" 
                      strokeWidth="2" 
                      strokeDasharray="4 2" 
                    />
                  )}

                  {/* Main dot */}
                  <motion.circle 
                    whileHover={{ scale: 1.1 }}
                    cx={pos.x} cy={pos.y} r={size} fill={color} opacity="0.85" 
                  />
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
                </motion.g>
              );
            })}
          </AnimatePresence>
        </svg>

        <div className="absolute bottom-4 right-4 text-xs text-stone-400 flex items-center gap-1 bg-white/80 p-2 rounded-lg backdrop-blur">
          <Info className="w-3 h-3" />
          Click a region to inspect
        </div>
      </motion.div>

      {/* Right panel */}
      <div className="w-80 flex flex-col gap-4 overflow-y-auto pr-2">
        <AnimatePresence mode="wait">
          {selectedData ? (
            <motion.div
              key="details"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-xl border border-stone-200 shadow-sm p-5"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-bold text-stone-800 text-xl">{selectedData.region.name}</h3>
                  <div className="text-sm text-stone-500">{selectedData.region.district}</div>
                </div>
                <button onClick={() => setSelected(null)} className="text-stone-400 hover:text-stone-600 text-xl leading-none p-1 bg-stone-100 rounded-full w-8 h-8 flex items-center justify-center transition-colors">×</button>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-stone-50 rounded-lg p-3">
                  <div className="text-xl font-bold text-stone-800">{((selectedData.region as any).farmers_count || (selectedData.region as any).farmersCount || 0).toLocaleString()}</div>
                  <div className="text-xs text-stone-500">Farmers</div>
                </div>
                <div className="bg-stone-50 rounded-lg p-3">
                  <div className="text-xl font-bold text-stone-800">{(((selectedData.region as any).area_hectares || (selectedData.region as any).areaHectares || 0) / 1000).toFixed(0)}k</div>
                  <div className="text-xs text-stone-500">Hectares</div>
                </div>
              </div>

              {selectedData.topAlert && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4"
                >
                  <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Top Alert</div>
                  <div className={`rounded-lg p-3 border-l-4 ${selectedData.topAlert.level === 'critical' ? 'bg-red-50 border-red-500' :
                    selectedData.topAlert.level === 'high' ? 'bg-orange-50 border-orange-500' :
                      'bg-yellow-50 border-yellow-500'
                    }`}>
                    <div className="font-semibold text-sm text-stone-800 mb-1">{selectedData.topAlert.title}</div>
                    <div className="text-xs text-stone-500">{selectedData.topAlert.affected_farmers} farmers · {selectedData.topAlert.affected_hectares} ha</div>
                    <div className="mt-2 text-2xl font-bold font-mono text-stone-700">Risk: {selectedData.topAlert.risk_score}</div>
                  </div>
                </motion.div>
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
                  <div className="mt-3">
                    <div className="text-xs text-stone-400 mb-1 flex justify-between">
                      <span>Drought Index</span>
                      <span className="font-medium">{Math.round(selectedData.weather.drought_index * 100)}%</span>
                    </div>
                    <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${selectedData.weather.drought_index * 100}%` }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className={`h-full rounded-full ${selectedData.weather.drought_index > 0.7 ? 'bg-red-500' : selectedData.weather.drought_index > 0.4 ? 'bg-orange-400' : 'bg-green-500'}`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedData.health && (
                <div>
                  <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Crop Health</div>
                  <div className="text-xs capitalize text-stone-500 mb-2">{selectedData.health.crop} · {selectedData.health.stage.replace(/_/g, ' ')}</div>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs text-stone-500 mb-1"><span>NDVI Score</span><span className="font-medium">{selectedData.health.ndvi_score.toFixed(2)}</span></div>
                      <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${selectedData.health.ndvi_score * 100}%` }}
                          transition={{ duration: 1, delay: 0.1, ease: "easeOut" }}
                          className="h-full bg-emerald-500 rounded-full" 
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-stone-500 mb-1"><span>Yield Forecast</span><span className="font-medium">{selectedData.health.yield_forecast_pct}%</span></div>
                      <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${selectedData.health.yield_forecast_pct}%` }}
                          transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
                          className={`h-full rounded-full ${selectedData.health.yield_forecast_pct >= 75 ? 'bg-green-500' : selectedData.health.yield_forecast_pct >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white rounded-xl border border-stone-200 shadow-sm p-5 text-center text-stone-400 text-sm"
            >
              <MapPin className="w-8 h-8 mx-auto mb-2 opacity-30" />
              Select a region on the map to view detailed risk information
            </motion.div>
          )}
        </AnimatePresence>

        {/* All Regions List */}
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-4">
          <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-3 flex items-center justify-between">
            <span>All States</span>
            <span className="bg-stone-100 px-2 py-0.5 rounded-full">{regionAlerts.length}</span>
          </div>
          <div className="space-y-2">
            {regionAlerts.map(({ region, topAlert, alertCount }) => (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                key={region.id}
                onClick={() => setSelected(region.id === selected ? null : region.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors border border-transparent ${selected === region.id ? 'bg-stone-100' : 'bg-stone-50 hover:bg-stone-100 hover:border-stone-200'}`}
              >
                <div className={`w-3 h-3 rounded-full flex-shrink-0 ${topAlert?.level === 'critical' ? 'bg-red-500' :
                  topAlert?.level === 'high' ? 'bg-orange-500' :
                    topAlert?.level === 'medium' ? 'bg-yellow-500' :
                      topAlert?.level === 'low' ? 'bg-green-500' :
                        'bg-stone-300'
                  }`} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-stone-700">{region.name}</div>
                  <div className="text-xs text-stone-400">{((region as any).farmers_count || (region as any).farmersCount || 0).toLocaleString()} farmers</div>
                </div>
                {alertCount > 0 && (
                  <span className="text-xs bg-white shadow-sm border border-stone-200 text-stone-600 px-2 py-1 rounded font-mono font-bold">
                    {alertCount}
                  </span>
                )}
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

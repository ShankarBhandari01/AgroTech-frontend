'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { Alert, AlertLevel, Region, WeatherReport, CropHealthReport } from '@/types';
import { MapPin, Info, Layers, Loader2 } from 'lucide-react';

// SSR-safe dynamic import for Leaflet real map
const RealRiskMap = dynamic(() => import('./RealRiskMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-stone-100 rounded-xl border border-stone-200">
      <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
      <span className="text-sm font-semibold text-stone-600">Loading GIS Map Tiles...</span>
    </div>
  ),
});

const levelColors: Record<AlertLevel, string> = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#22c55e',
};

const levelBg: Record<AlertLevel, string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-yellow-500',
  low: 'bg-green-500',
};

// Standard Nigeria State Coordinates Fallback
const NIGERIA_STATE_COORDS: Record<string, { lat: number; lng: number }> = {
  'Kano State': { lat: 11.9964, lng: 8.5167 },
  'Kano': { lat: 11.9964, lng: 8.5167 },
  'Kaduna State': { lat: 10.5105, lng: 7.4165 },
  'Kaduna': { lat: 10.5105, lng: 7.4165 },
  'Benue State': { lat: 7.7337, lng: 8.5214 },
  'Benue': { lat: 7.7337, lng: 8.5214 },
  'Plateau State': { lat: 9.2182, lng: 9.5179 },
  'Plateau': { lat: 9.2182, lng: 9.5179 },
  'Oyo State': { lat: 7.843, lng: 3.9368 },
  'Oyo': { lat: 7.843, lng: 3.9368 },
  'Ogun State': { lat: 7.1604, lng: 3.3483 },
  'Ogun': { lat: 7.1604, lng: 3.3483 },
  'Kebbi State': { lat: 12.4539, lng: 4.1975 },
  'Kebbi': { lat: 12.4539, lng: 4.1975 },
  'Sokoto State': { lat: 13.0627, lng: 5.2339 },
  'Sokoto': { lat: 13.0627, lng: 5.2339 },
  'Niger State': { lat: 10.0, lng: 6.0 },
  'Niger': { lat: 10.0, lng: 6.0 },
  'Enugu State': { lat: 6.4584, lng: 7.5464 },
  'Enugu': { lat: 6.4584, lng: 7.5464 },
  'Cross River State': { lat: 5.8702, lng: 8.5988 },
  'Cross River': { lat: 5.8702, lng: 8.5988 },
  'Borno State': { lat: 11.8333, lng: 13.15 },
  'Borno': { lat: 11.8333, lng: 13.15 },
  'Taraba State': { lat: 7.8704, lng: 10.774 },
  'Taraba': { lat: 7.8704, lng: 10.774 },
  'Adamawa State': { lat: 9.3265, lng: 12.3984 },
  'Adamawa': { lat: 9.3265, lng: 12.3984 },
  'Jigawa State': { lat: 12.228, lng: 9.5616 },
  'Jigawa': { lat: 12.228, lng: 9.5616 },
};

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
    
    let lat = Number((r as any).coordinates?.lat ?? (r as any).latitude ?? 0);
    let lng = Number((r as any).coordinates?.lng ?? (r as any).longitude ?? 0);

    // Fallback coordinates lookup by state name
    if (!lat || !lng) {
      const stateCoords = NIGERIA_STATE_COORDS[r.name] || NIGERIA_STATE_COORDS[`${r.name} State`];
      if (stateCoords) {
        lat = stateCoords.lat;
        lng = stateCoords.lng;
      } else {
        // Spread evenly over Nigeria if unknown
        lat = 8.5 + (Math.random() * 4 - 2);
        lng = 7.5 + (Math.random() * 4 - 2);
      }
    }
    
    return { 
      region: { ...r }, 
      topAlert, 
      weather: regionWeather, 
      health, 
      alertCount: regionAlertList.length,
      lat,
      lng
    };
  });

  const selectedData = selected ? regionAlerts.find(d => d.region.id === selected) : null;

  return (
    <div className="flex gap-6 h-[calc(100vh-120px)] w-full">
      {/* Real GIS Leaflet Map Section */}
      <motion.div 
        layout
        className="flex-1 bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden relative"
      >
        {/* Floating Alert Level Legend (Top Left) */}
        <div className="absolute top-4 left-4 z-[400]">
          <div className="bg-white/90 backdrop-blur rounded-xl p-3 border border-stone-200 shadow-md">
            <div className="text-[11px] font-bold text-stone-700 mb-2 uppercase tracking-wide">Alert Level</div>
            {(['critical', 'high', 'medium', 'low'] as AlertLevel[]).map(level => (
              <div key={level} className="flex items-center gap-2 text-xs font-semibold text-stone-700 mb-1">
                <div className={`w-3 h-3 rounded-full ${levelBg[level]}`} />
                <span className="capitalize">{level}</span>
              </div>
            ))}
            <div className="flex items-center gap-2 text-xs text-stone-500 mt-2 pt-2 border-t border-stone-200">
              <div className="w-3 h-3 rounded-full bg-stone-400" />
              <span>Normal State</span>
            </div>
            <div className="text-[11px] font-semibold text-stone-500 mt-2">
              Regions Active: {regions.length}
            </div>
          </div>
        </div>

        {/* Real Leaflet Map */}
        <RealRiskMap
          regionAlerts={regionAlerts}
          selectedRegionId={selected}
          onSelectRegion={(id) => setSelected(id)}
        />

        <div className="absolute bottom-4 right-4 z-[400] text-xs text-stone-600 font-semibold flex items-center gap-1.5 bg-white/90 px-3 py-1.5 rounded-xl border border-stone-200 shadow-md backdrop-blur">
          <Info className="w-3.5 h-3.5 text-emerald-600" />
          Click any region marker to inspect risk & climate telemetry
        </div>
      </motion.div>

      {/* Right Sidebar Details Panel */}
      <div className="w-80 flex flex-col gap-4 overflow-y-auto pr-1">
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
                <button 
                  onClick={() => setSelected(null)} 
                  className="text-stone-400 hover:text-stone-600 text-xl leading-none p-1 bg-stone-100 rounded-full w-8 h-8 flex items-center justify-center transition-colors"
                >
                  ×
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-stone-50 rounded-lg p-3 border border-stone-100">
                  <div className="text-xl font-bold text-stone-800">
                    {((selectedData.region as any).farmers_count || (selectedData.region as any).farmersCount || 0).toLocaleString()}
                  </div>
                  <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Farmers</div>
                </div>
                <div className="bg-stone-50 rounded-lg p-3 border border-stone-100">
                  <div className="text-xl font-bold text-stone-800">
                    {(((selectedData.region as any).area_hectares || (selectedData.region as any).areaHectares || 0) / 1000).toFixed(0)}k
                  </div>
                  <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Hectares</div>
                </div>
              </div>

              {selectedData.topAlert && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4"
                >
                  <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Top Active Alert</div>
                  <div className={`rounded-xl p-3.5 border-l-4 ${
                    selectedData.topAlert.level === 'critical' ? 'bg-red-50 border-red-500' :
                    selectedData.topAlert.level === 'high' ? 'bg-orange-50 border-orange-500' :
                    'bg-yellow-50 border-yellow-500'
                  }`}>
                    <div className="font-bold text-sm text-stone-900 mb-1">{selectedData.topAlert.title}</div>
                    <div className="text-xs text-stone-600 font-medium">
                      {selectedData.topAlert.affected_farmers} farmers · {selectedData.topAlert.affected_hectares} ha
                    </div>
                    <div className="mt-2 text-xl font-bold font-mono text-stone-800">
                      Risk Score: {selectedData.topAlert.risk_score}
                    </div>
                  </div>
                </motion.div>
              )}

              {selectedData.weather && (
                <div className="mb-4">
                  <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Weather Today</div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-stone-700 bg-stone-50 p-3 rounded-xl border border-stone-100">
                    <div>🌡 {selectedData.weather.temperature_min}–{selectedData.weather.temperature_max}°C</div>
                    <div>💧 {selectedData.weather.rainfall_mm}mm</div>
                    <div>🌬 {selectedData.weather.wind_speed_kmh} km/h</div>
                    <div>💦 {selectedData.weather.humidity_pct}% RH</div>
                  </div>
                  <div className="mt-3">
                    <div className="text-xs text-stone-500 mb-1 flex justify-between font-semibold">
                      <span>Drought Index</span>
                      <span className="font-bold">{Math.round(selectedData.weather.drought_index * 100)}%</span>
                    </div>
                    <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${selectedData.weather.drought_index * 100}%` }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className={`h-full rounded-full ${selectedData.weather.drought_index > 0.7 ? 'bg-red-500' : selectedData.weather.drought_index > 0.4 ? 'bg-orange-400' : 'bg-emerald-500'}`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedData.health && (
                <div>
                  <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Crop Health</div>
                  <div className="text-xs font-semibold capitalize text-stone-600 mb-2">
                    {selectedData.health.crop} · {selectedData.health.stage.replace(/_/g, ' ')}
                  </div>
                  <div className="space-y-3 bg-stone-50 p-3 rounded-xl border border-stone-100">
                    <div>
                      <div className="flex justify-between text-xs text-stone-600 mb-1 font-semibold">
                        <span>NDVI Score</span>
                        <span className="font-bold text-stone-900">{selectedData.health.ndvi_score.toFixed(2)}</span>
                      </div>
                      <div className="h-2 bg-stone-200 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${selectedData.health.ndvi_score * 100}%` }}
                          transition={{ duration: 1, delay: 0.1, ease: "easeOut" }}
                          className="h-full bg-emerald-500 rounded-full" 
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-stone-600 mb-1 font-semibold">
                        <span>Yield Forecast</span>
                        <span className="font-bold text-stone-900">{selectedData.health.yield_forecast_pct}%</span>
                      </div>
                      <div className="h-2 bg-stone-200 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${selectedData.health.yield_forecast_pct}%` }}
                          transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
                          className={`h-full rounded-full ${selectedData.health.yield_forecast_pct >= 75 ? 'bg-emerald-500' : selectedData.health.yield_forecast_pct >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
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
              <MapPin className="w-8 h-8 mx-auto mb-2 opacity-30 text-emerald-600" />
              Click any state marker on the interactive GIS map to inspect detailed risk, climate, and telemetry details.
            </motion.div>
          )}
        </AnimatePresence>

        {/* All Regions List */}
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-4">
          <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-3 flex items-center justify-between">
            <span>All States</span>
            <span className="bg-stone-100 text-stone-700 text-xs font-bold px-2 py-0.5 rounded-full">
              {regionAlerts.length}
            </span>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {regionAlerts.map(({ region, topAlert, alertCount }) => (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                key={region.id}
                onClick={() => setSelected(region.id === selected ? null : region.id)}
                className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors border ${
                  selected === region.id ? 'bg-emerald-50 border-emerald-300' : 'bg-stone-50 hover:bg-stone-100 border-stone-200/60'
                }`}
              >
                <div className={`w-3 h-3 rounded-full flex-shrink-0 ${
                  topAlert?.level === 'critical' ? 'bg-red-500' :
                  topAlert?.level === 'high' ? 'bg-orange-500' :
                  topAlert?.level === 'medium' ? 'bg-yellow-500' :
                  topAlert?.level === 'low' ? 'bg-green-500' :
                  'bg-stone-400'
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-stone-800">{region.name}</div>
                  <div className="text-[11px] text-stone-400 font-medium">
                    {((region as any).farmers_count || (region as any).farmersCount || 0).toLocaleString()} farmers
                  </div>
                </div>
                {alertCount > 0 && (
                  <span className="text-xs bg-white shadow-sm border border-stone-200 text-stone-700 px-2 py-0.5 rounded-lg font-mono font-bold">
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

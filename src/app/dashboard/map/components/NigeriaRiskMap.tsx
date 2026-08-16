'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Alert, AlertLevel, Region, WeatherReport, CropHealthReport } from '@/types';
import { MapPin, Info, Layers, Loader2, ArrowUpRight, CloudSun } from 'lucide-react';

// SSR-safe dynamic import for Leaflet real map
const RealRiskMap = dynamic(() => import('./RealRiskMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-white rounded-2xl border border-slate-800">
      <Loader2 className="w-8 h-8 text-sky-400 animate-spin mb-3" />
      <span className="text-xs font-mono text-faint">Loading GIS Satellite & Risk Tiles...</span>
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
  'Adamawa State': { lat: 9.3265, lng: 12.3984 },
  'Adamawa': { lat: 9.3265, lng: 12.3984 },
  'Kaduna State': { lat: 10.5105, lng: 7.4165 },
  'Kaduna': { lat: 10.5105, lng: 7.4165 },
  'Kano State': { lat: 11.9964, lng: 8.5167 },
  'Kano': { lat: 11.9964, lng: 8.5167 },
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
  'Jigawa State': { lat: 12.228, lng: 9.5616 },
  'Jigawa': { lat: 12.228, lng: 9.5616 },
};

interface NigeriaRiskMapProps {
  regions: Region[];
  alerts: Alert[];
  weather: WeatherReport[];
  cropHealth: CropHealthReport[];
}

/** Stable ±2° offset derived from a name, so the same region always lands in the same spot. */
function jitterFromName(name: string): [number, number] {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  const a = ((hash >>> 0) % 1000) / 1000;
  const b = ((hash >>> 10) % 1000) / 1000;
  return [a * 4 - 2, b * 4 - 2];
}

export default function NigeriaRiskMap({ regions, alerts, weather, cropHealth }: NigeriaRiskMapProps) {
  const [selected, setSelected] = useState<string | null>(null);

  const getRealRegionId = (id: string) => id;

  const regionAlerts = regions.map(r => {
    const rId = r.id || (r as any).region_id || 'unknown';
    const rName = r.name || (r as any).region_name || (r as any).region_id || 'Zone';
    const safeRegion = { ...r, id: rId, name: rName };

    const regionAlertList = alerts.filter(a => getRealRegionId(a.region_id) === rId);
    const topAlert: Alert | undefined = regionAlertList.sort((a, b) => b.risk_score - a.risk_score)[0];
    const regionWeather = weather.find(w => getRealRegionId(w.region_id) === rId || (w as any).region_name === rName);
    const health = cropHealth.find(c => getRealRegionId(c.region_id) === rId || (c as any).region_name === rName);
    
    let lat = Number((r as any).coordinates?.lat ?? (r as any).latitude ?? 0);
    let lng = Number((r as any).coordinates?.lng ?? (r as any).longitude ?? 0);

    // Fallback coordinates lookup by state name
    if (!lat || !lng) {
      const stateCoords = NIGERIA_STATE_COORDS[rName] || NIGERIA_STATE_COORDS[`${rName} State`];
      if (stateCoords) {
        lat = stateCoords.lat;
        lng = stateCoords.lng;
      } else {
        // Scattered deterministically from the region's own name, not Math.random(): a random
        // fallback re-rolls on every render, so an unmapped region's marker physically jumped
        // around the map each time anything on the page changed.
        const [dLat, dLng] = jitterFromName(rName);
        lat = 8.5 + dLat;
        lng = 7.5 + dLng;
      }
    }

    return {
      region: safeRegion,
      topAlert,
      weather: regionWeather,
      health,
      alertCount: regionAlertList.length,
      lat,
      lng,
    };
  });

  const selectedData = regionAlerts.find(ra => ra.region.id === selected);

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-[calc(100vh-140px)] min-h-[600px]">
      {/* Interactive Map Area */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex-1 relative rounded-2xl overflow-hidden border border-line shadow-md bg-slate-900"
      >
        <RealRiskMap
          regionAlerts={regionAlerts}
          selectedRegionId={selected}
          onSelectRegion={setSelected}
        />

        {/* Floating Top Header Banner */}
        <div className="absolute top-4 left-4 z-[400] bg-slate-900/90 text-white p-3 rounded-xl backdrop-blur-md border border-slate-700/80 shadow-lg max-w-xs pointer-events-auto">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Layers className="w-4 h-4 text-sky-400" />
            <span>Interactive Regional Risk GIS Map</span>
          </div>
          <p className="text-[11px] text-faint mt-1">
            Real-time geospatial hotspot overlay combining Leaflet cartography, Open-Meteo telemetry & NDVI health.
          </p>
        </div>

        {/* Legend Overlay */}
        <div className="absolute bottom-4 left-4 z-[400] bg-slate-900/90 text-white p-3 rounded-xl backdrop-blur-md border border-slate-700/80 shadow-lg text-xs space-y-1.5 pointer-events-auto">
          <div className="font-bold text-[11px] text-faint uppercase tracking-wider mb-1">Risk Severity</div>
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500" /> Critical Risk (80+)</div>
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-orange-500" /> High Warning (60-79)</div>
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-yellow-500" /> Moderate (40-59)</div>
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-emerald-500" /> Low Risk (&lt;40)</div>
        </div>

        {/* Quick Helper Tip */}
        <div className="absolute bottom-4 right-4 z-[400] bg-slate-900/90 text-white px-3 py-1.5 rounded-xl backdrop-blur-md border border-slate-700/80 text-xs font-semibold flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-sky-400" />
          Click any state pin to inspect telemetry & open 168h window
        </div>
      </motion.div>

      {/* Right Sidebar Details Panel */}
      <div className="w-full lg:w-80 flex flex-col gap-4 overflow-y-auto pr-1">
        <AnimatePresence mode="wait">
          {selectedData ? (
            <motion.div
              key="details"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="bg-surface rounded-2xl border border-line/80 shadow-sm p-5 space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-content text-xl">{selectedData.region.name}</h3>
                  <div className="text-xs text-muted font-mono mt-0.5">{selectedData.lat.toFixed(4)}° N, {selectedData.lng.toFixed(4)}° E</div>
                </div>
                <button 
                  onClick={() => setSelected(null)} 
                  className="text-faint hover:text-muted text-xl leading-none p-1 bg-subtle rounded-full w-8 h-8 flex items-center justify-center transition-colors"
                >
                  ×
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-subtle rounded-xl p-3 border border-line">
                  <div className="text-xl font-bold text-content">
                    {((selectedData.region as any).farmers_count || (selectedData.region as any).farmersCount || 450).toLocaleString()}
                  </div>
                  <div className="text-[10px] font-bold text-faint uppercase tracking-wider">Farmers</div>
                </div>
                <div className="bg-subtle rounded-xl p-3 border border-line">
                  <div className="text-xl font-bold text-content">
                    {(((selectedData.region as any).area_hectares || (selectedData.region as any).areaHectares || 15000) / 1000).toFixed(0)}k
                  </div>
                  <div className="text-[10px] font-bold text-faint uppercase tracking-wider">Hectares</div>
                </div>
              </div>

              {selectedData.topAlert && (
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-faint uppercase tracking-wider">Active Regional Alert</div>
                  <div className={`rounded-xl p-3.5 border-l-4 ${
                    selectedData.topAlert.level === 'critical' ? 'bg-rose-50 border-rose-500' :
                    selectedData.topAlert.level === 'high' ? 'bg-amber-50 border-amber-500' :
                    'bg-yellow-50 border-yellow-500'
                  }`}>
                    <div className="font-bold text-sm text-content">{selectedData.topAlert.title}</div>
                    <div className="text-xs text-muted font-mono mt-1">
                      Risk Index: {selectedData.topAlert.risk_score}/100
                    </div>
                  </div>
                </div>
              )}

              {selectedData.weather && (
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-faint uppercase tracking-wider">Open-Meteo Telemetry</div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-content bg-subtle p-3 rounded-xl border border-line font-mono">
                    <div>🌡 {selectedData.weather.temperature_min}–{selectedData.weather.temperature_max}°C</div>
                    <div>💧 {selectedData.weather.rainfall_mm}mm</div>
                    <div>🌬 {selectedData.weather.wind_speed_kmh}km/h</div>
                    <div>💦 {selectedData.weather.humidity_pct}% RH</div>
                  </div>
                </div>
              )}

              {/* Direct Link to Dedicated Microclimate Window */}
              <Link
                href={`/dashboard/weather/${encodeURIComponent(selectedData.region.name)}`}
                className="mt-4 flex items-center justify-center gap-2 w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-md transition active:scale-95"
              >
                <CloudSun className="w-4 h-4" />
                <span>Launch 168h Weather Window</span>
                <ArrowUpRight className="w-4 h-4 ml-auto" />
              </Link>
            </motion.div>
          ) : (
            <motion.div
              key="placeholder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-surface rounded-2xl border border-line/80 shadow-sm p-6 text-center space-y-3"
            >
              <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200/60 text-sky-600 flex items-center justify-center mx-auto shadow-2xs">
                <MapPin className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-content text-sm">Geospatial Inspection</h4>
              <p className="text-xs text-muted leading-relaxed">
                Click any interactive region pin on the GIS map to inspect live satellite telemetry, risk indices & launch its dedicated 168h microclimate analytics window.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

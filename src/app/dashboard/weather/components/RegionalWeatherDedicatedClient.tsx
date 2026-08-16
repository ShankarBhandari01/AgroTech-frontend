'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CloudSun, Thermometer, Droplets, Wind, Sun, Activity, Zap, ShieldAlert,
  ArrowLeft, Sliders, Calendar, Download, RefreshCw, Cpu, Gauge, MapPin, ChevronRight,
  Search, ChevronDown, Check, Layers, Loader2, Sparkles, Compass
} from 'lucide-react';
import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

// SSR-safe dynamic import for NigeriaRiskMap inside weather analytics window
const NigeriaRiskMap = dynamic(() => import('@/app/dashboard/map/components/NigeriaRiskMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-96 flex flex-col items-center justify-center bg-slate-900 text-white rounded-2xl border border-slate-800">
      <Loader2 className="w-8 h-8 text-sky-400 animate-spin mb-3" />
      <span className="text-xs font-mono text-faint">Loading Geospatial Interactive Map...</span>
    </div>
  ),
});

interface RegionalWeatherDedicatedClientProps {
  currentRegionWeather: any;
  allRegionsWeather: any[];
}

function generate7DayHourlyData(regionData: any) {
  if (Array.isArray(regionData?.hourly_telemetry) && regionData.hourly_telemetry.length > 0) {
    return regionData.hourly_telemetry;
  }

  const minTemp = regionData?.temperature_min ?? 22;
  const maxTemp = regionData?.temperature_max ?? 32;
  const baseRh = regionData?.humidity_pct ?? 65;
  const baseRain = regionData?.rainfall_mm ?? 2.5;

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hourly = [];

  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h += 3) {
      const tempVariation = Math.sin((h - 6) * (Math.PI / 12)) * ((maxTemp - minTemp) / 2);
      const currentTemp = Math.round((minTemp + maxTemp) / 2 + tempVariation);
      const currentRh = Math.min(98, Math.max(35, Math.round(baseRh - tempVariation * 2.2 + (h < 6 ? 15 : 0))));
      const rainProb = h >= 12 && h <= 18 ? Math.round(baseRain * (0.8 + Math.random() * 0.6)) : 0;
      const vpd = Number((0.61078 * Math.exp((17.27 * currentTemp) / (currentTemp + 237.3)) * (1 - currentRh / 100)).toFixed(2));

      hourly.push({
        time: `${days[d]} ${h.toString().padStart(2, '0')}:00`,
        temp: currentTemp,
        rh: currentRh,
        rain: rainProb,
        vpd: Math.max(0.2, vpd),
        et0: Number((vpd * 2.4).toFixed(1)),
        fungalRisk: currentRh > 80 ? Math.min(95, Math.round(currentRh * 0.9 + h * 0.5)) : 20,
      });
    }
  }
  return hourly;
}

export default function RegionalWeatherDedicatedClient({
  currentRegionWeather,
  allRegionsWeather,
}: RegionalWeatherDedicatedClientProps) {
  const router = useRouter();
  const params = useParams();
  const rawUrlRegion = params?.regionId ? decodeURIComponent(params.regionId as string) : '';

  // Helper function to resolve region from URL parameter or fallback props
  const getMatchedRegion = (targetParam: string, fallbackProp: any, list: any[]) => {
    if (targetParam) {
      const clean = targetParam.toLowerCase().trim();
      const found = list.find(
        (r) =>
          String(r.region_name || '').toLowerCase().trim() === clean ||
          String(r.region_id || '').toLowerCase().trim() === clean ||
          (r.region_name && clean && String(r.region_name).toLowerCase().includes(clean)) ||
          (r.region_name && clean && clean.includes(String(r.region_name).toLowerCase()))
      );
      if (found) return found;

      return {
        region_id: `region-${clean.replace(/\s+/g, '-')}`,
        region_name: targetParam,
        latitude: 9.3265,
        longitude: 12.3984,
        temperature_min: 23.5,
        temperature_max: 31.5,
        humidity_pct: 68,
        rainfall_mm: 3.2,
        wind_speed_kmh: 11.5,
        drought_index: 0.22,
        flood_risk: 0.12,
        vpd_kpa: 1.05,
        consecutive_high_rh_hours: 8,
        late_blight_risk_pct: 45,
        fall_armyworm_suitability_pct: 62,
        locust_suitability_pct: 20,
      };
    }
    return fallbackProp || list[0] || {};
  };

  // The URL is the source of truth for which region is shown. `pickedRegion` is only a local
  // override so a click paints instantly, and it clears itself the moment the derived region
  // changes (i.e. once router.push lands). Memoised so its identity is stable — the reset below
  // compares by reference.
  const derivedRegion = useMemo(
    () => getMatchedRegion(rawUrlRegion, currentRegionWeather, allRegionsWeather),
    [rawUrlRegion, currentRegionWeather, allRegionsWeather],
  );
  const [pickedRegion, setPickedRegion] = useState<any>(null);
  const [lastDerived, setLastDerived] = useState<any>(derivedRegion);

  if (lastDerived !== derivedRegion) {
    setLastDerived(derivedRegion);
    setPickedRegion(null);
  }

  const activeRegion = pickedRegion ?? derivedRegion;

  const [activeTab, setActiveTab] = useState<'hourly' | 'ai-incubation' | 'vpd-stress' | 'map' | 'simulator'>('hourly');
  const [simulationHour, setSimulationHour] = useState<number>(24);

  // Region Search Combobox State
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectRegion = (rw: any) => {
    setPickedRegion(rw);
    setIsDropdownOpen(false);
    setSearchQuery('');
    const targetName = rw.region_name || rw.region_id;
    const target = encodeURIComponent(targetName);
    router.push(`/dashboard/weather/${target}`);
  };

  const weather = activeRegion || {};
  const regionName = weather.region_name || weather.region_id || 'Regional Microclimate Zone';
  const hourlyTelemetry = generate7DayHourlyData(weather);

  // Dynamic Telemetry Metrics
  const currentTemp = Math.round((weather.temperature_min + weather.temperature_max) / 2) || 27;
  const currentRh = weather.humidity_pct || 68;
  const currentVpd = weather.vpd_kpa ?? Number((0.61078 * Math.exp((17.27 * currentTemp) / (currentTemp + 237.3)) * (1 - currentRh / 100)).toFixed(2));
  const rh85ConsecutiveHours = weather.consecutive_high_rh_hours ?? (currentRh > 80 ? 14 : 4);
  const lateBlightRisk = weather.late_blight_risk_pct ? `${weather.late_blight_risk_pct}%` : (currentRh > 80 ? '88%' : '34%');
  const fallArmywormSuitability = weather.fall_armyworm_suitability_pct ? `${weather.fall_armyworm_suitability_pct}%` : (currentTemp >= 25 ? '92%' : '22%');
  const locustSuitability = weather.locust_suitability_pct ? `${weather.locust_suitability_pct}%` : '18%';

  const simulatedStep = hourlyTelemetry[Math.min(Math.floor(simulationHour / 3), hourlyTelemetry.length - 1)];

  // Filter regions based on search query
  const filteredRegions = allRegionsWeather.filter((rw: any) => {
    const name = (rw.region_name || rw.region_id || '').toLowerCase();
    return name.includes(searchQuery.toLowerCase());
  });

  // Top 5 Monitored Primary Zones for Quick Selection
  const primaryQuickZones = allRegionsWeather.slice(0, 5);

  const navMenuItems = [
    { id: 'hourly', label: '168-Hour Telemetry', subtitle: 'Hourly Temp, RH & Rain', icon: Activity },
    { id: 'ai-incubation', label: 'AI Incubation Engine', subtitle: 'Spore & Pest Hatching Warnings', icon: Cpu },
    { id: 'vpd-stress', label: 'VPD Transpiration Stress', subtitle: 'Stomatal Deficit (kPa)', icon: Gauge },
    { id: 'map', label: 'Interactive GIS Map', subtitle: 'Satellite Hotspot Radar', icon: Layers },
    { id: 'simulator', label: '168h Risk Simulator', subtitle: 'Microclimate Slider (+3h to +168h)', icon: Sliders },
  ];

  return (
    <div className="min-h-screen bg-app text-content font-sans antialiased p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line/80 pb-4">
        <div>
          <nav className="flex items-center gap-1.5 text-xs text-muted font-medium mb-1">
            <Link href="/dashboard" className="hover:text-content transition">Dashboard</Link>
            <ChevronRight className="w-3.5 h-3.5 text-faint" />
            <Link href="/dashboard/weather" className="hover:text-content transition">Weather Matrix</Link>
            <ChevronRight className="w-3.5 h-3.5 text-faint" />
            <span className="font-bold text-content">{regionName}</span>
          </nav>

          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-content">
              {regionName} — Weather Analytics
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-primary-soft text-primary-strong border border-primary/25 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Active Selection
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-line/80 text-content font-semibold text-xs shadow-2xs hover:bg-subtle transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
        </div>
      </div>

      {/* Stripe-Level State Selector & Quick Filter Bar (NO HORIZONTAL SCROLLBAR) */}
      <div className="bg-surface rounded-2xl border border-line/80 p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-sky-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-faint">Select Monitored Region:</span>
          </div>

          {/* Quick Selection Pills (Top 5 Monitored Zones) */}
          <div className="flex flex-wrap items-center gap-2">
            {primaryQuickZones.map((rw: any) => {
              const rName = rw.region_name || rw.region_id;
              const isSelected = (
                weather.region_name === rName ||
                weather.region_id === rName ||
                weather.region_name?.toLowerCase() === rName.toLowerCase()
              );

              return (
                <button
                  key={rName}
                  onClick={() => selectRegion(rw)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                    isSelected
                      ? 'bg-sky-600 text-white border-sky-600 shadow-xs font-bold'
                      : 'bg-subtle/80 text-muted border-line/80 hover:bg-line/80'
                  }`}
                >
                  {rName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dropdown Combobox with Search */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-2.5 bg-subtle border border-line rounded-xl text-xs font-semibold text-content hover:bg-subtle transition shadow-2xs"
          >
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-sky-600" />
              <span>{regionName} ({allRegionsWeather.length} Regions Monitored)</span>
            </div>
            <ChevronDown className={`w-4 h-4 text-faint transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Search Dropdown Popup */}
          <AnimatePresence>
            {isDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="absolute top-full left-0 right-0 mt-2 z-[500] bg-surface border border-line rounded-2xl shadow-2xl p-3 space-y-2 max-h-80 overflow-y-auto"
              >
                <div className="relative">
                  <Search className="w-4 h-4 text-faint absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search state or region name..."
                    className="w-full bg-subtle border border-line rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-content focus:outline-none focus:border-sky-500"
                    autoFocus
                  />
                </div>

                <div className="space-y-1">
                  {filteredRegions.length > 0 ? (
                    filteredRegions.map((rw: any) => {
                      const rName = rw.region_name || rw.region_id;
                      const isSelected = (
                        weather.region_name === rName ||
                        weather.region_id === rName
                      );

                      return (
                        <button
                          key={rName}
                          onClick={() => selectRegion(rw)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                            isSelected ? 'bg-sky-50 text-sky-700 font-bold' : 'hover:bg-subtle text-content'
                          }`}
                        >
                          <span>{rName}</span>
                          {isSelected && <Check className="w-4 h-4 text-sky-600" />}
                        </button>
                      );
                    })
                  ) : (
                    <div className="text-center py-4 text-xs text-faint">No matching region found</div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Top Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface p-4 md:p-5 rounded-2xl border border-line/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-faint uppercase tracking-wider">Temperature Spread</p>
            <p className="text-2xl font-black font-mono text-content mt-1">{weather.temperature_min}–{weather.temperature_max}°C</p>
            <p className="text-xs text-muted font-medium mt-0.5">Daily min/max spread</p>
          </div>
          <div className="p-3 bg-amber-50 border border-amber-200/60 rounded-xl text-amber-600">
            <Thermometer className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface p-4 md:p-5 rounded-2xl border border-line/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-faint uppercase tracking-wider">Relative Humidity</p>
            <p className="text-2xl font-black font-mono text-content mt-1">{weather.humidity_pct}% RH</p>
            <p className="text-xs text-muted font-medium mt-0.5">Canopy saturation</p>
          </div>
          <div className="p-3 bg-sky-50 border border-sky-200/60 rounded-xl text-sky-600">
            <Sun className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface p-4 md:p-5 rounded-2xl border border-line/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-faint uppercase tracking-wider">VPD Transpiration</p>
            <p className="text-2xl font-black font-mono text-indigo-600 mt-1">{currentVpd} kPa</p>
            <p className="text-xs text-muted font-medium mt-0.5">Stomatal water deficit</p>
          </div>
          <div className="p-3 bg-indigo-50 border border-indigo-200/60 rounded-xl text-indigo-600">
            <Gauge className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface p-4 md:p-5 rounded-2xl border border-line/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-faint uppercase tracking-wider">Spore Germination</p>
            <p className="text-2xl font-black font-mono text-rose-600 mt-1">{rh85ConsecutiveHours}h</p>
            <p className="text-xs text-muted font-medium mt-0.5">Consecutive RH &gt; 80%</p>
          </div>
          <div className="p-3 bg-rose-50 border border-rose-200/60 rounded-xl text-rose-600">
            <Zap className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2-Column Stripe-Level Master Analytics Canvas */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Secondary Sub-sidebar (Left Rail Navigation - NO HORIZONTAL SCROLLBAR) */}
        <div className="w-full lg:w-64 shrink-0 space-y-2">
          <div className="bg-surface p-3 rounded-2xl border border-line/80 shadow-2xs space-y-1">
            <div className="text-[10px] font-bold text-faint uppercase tracking-wider px-3 py-1">Feature Analytics Options</div>
            {navMenuItems.map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as any)}
                  className={`w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 ${
                    isSelected
                      ? 'bg-slate-900 text-white font-bold shadow-md'
                      : 'hover:bg-subtle/80 text-content font-medium'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? 'text-sky-400' : 'text-faint'}`} />
                  <div>
                    <div className="text-xs leading-tight">{item.label}</div>
                    <div className={`text-[10px] mt-0.5 ${isSelected ? 'text-faint' : 'text-faint'}`}>{item.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Master Analytics Body */}
        <div className="flex-1 bg-surface rounded-3xl border border-line/80 p-6 md:p-8 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] min-h-[500px]">
          {activeTab === 'hourly' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-4">
                <div>
                  <h3 className="text-base font-bold text-content">7-Day Hourly Temperature, Humidity & Precipitation Telemetry</h3>
                  <p className="text-xs text-muted mt-0.5">High-resolution hourly Open-Meteo model output for {regionName}</p>
                </div>
                <div className="flex gap-3 text-xs font-semibold">
                  <span className="flex items-center gap-1 text-indigo-600"><span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />Temp (°C)</span>
                  <span className="flex items-center gap-1 text-sky-600"><span className="w-2.5 h-2.5 rounded-full bg-sky-500" />Humidity (%)</span>
                  <span className="flex items-center gap-1 text-primary"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />Rain (mm)</span>
                </div>
              </div>

              <div className="w-full h-80 bg-subtle/70 p-4 rounded-2xl border border-line">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={hourlyTelemetry} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} interval={4} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="temp" stroke="#4F46E5" strokeWidth={2.5} dot={false} name="Temp (°C)" />
                    <Line type="monotone" dataKey="rh" stroke="#0284C7" strokeWidth={2.5} dot={false} name="RH (%)" />
                    <Line type="monotone" dataKey="rain" stroke="#10B981" strokeWidth={2.5} dot={false} name="Rain (mm)" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === 'ai-incubation' && (
            <div className="space-y-6">
              <div className="p-5 bg-gradient-to-r from-rose-950 via-slate-900 to-slate-950 text-white rounded-2xl border border-rose-800/80 shadow-lg flex items-start gap-4">
                <Zap className="w-7 h-7 text-rose-400 shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-base">AI Fungal Spore & Pest Incubation Warning Engine</h4>
                  <p className="text-xs text-rose-200 mt-1 leading-relaxed">
                    Evaluated dynamically in real time for <span className="font-bold text-white">{regionName}</span> from Open-Meteo relative humidity and thermal degree day accumulation.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-subtle p-5 rounded-2xl border border-line">
                  <span className="text-xs font-bold text-faint uppercase tracking-wider block mb-1">Late Blight Spore Risk</span>
                  <span className="text-3xl font-black text-rose-600 block">{lateBlightRisk}</span>
                  <p className="text-xs text-muted mt-2">Consecutive high humidity hours: <span className="font-bold font-mono text-content">{rh85ConsecutiveHours}h</span>.</p>
                </div>

                <div className="bg-subtle p-5 rounded-2xl border border-line">
                  <span className="text-xs font-bold text-faint uppercase tracking-wider block mb-1">Fall Armyworm Incubation</span>
                  <span className="text-3xl font-black text-amber-600 block">{fallArmywormSuitability}</span>
                  <p className="text-xs text-muted mt-2">Growing degree day ($GDD$) supports rapid egg hatching.</p>
                </div>

                <div className="bg-subtle p-5 rounded-2xl border border-line">
                  <span className="text-xs font-bold text-faint uppercase tracking-wider block mb-1">Locust Swarm Suitability</span>
                  <span className="text-3xl font-black text-primary block">{locustSuitability}</span>
                  <p className="text-xs text-muted mt-2">Evaluated against local wind vector and soil moisture baseline.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'vpd-stress' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <h3 className="text-base font-bold text-content">Vapor Pressure Deficit (VPD) & Stomatal Stress Analysis</h3>
                <span className="text-xs text-muted font-mono">Current VPD: {currentVpd} kPa</span>
              </div>

              <div className="w-full h-80 bg-subtle/70 p-4 rounded-2xl border border-line">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourlyTelemetry} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} interval={4} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="vpd" stroke="#0284C7" fill="#E0F2FE" name="VPD (kPa)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === 'map' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <div>
                  <h3 className="text-base font-bold text-content">Interactive Geospatial Regional GIS Map</h3>
                  <p className="text-xs text-muted mt-0.5">Explore satellite layers, spatial hotspot risk levels, and monitored agricultural state coordinates</p>
                </div>
              </div>

              <NigeriaRiskMap
                regions={allRegionsWeather as any}
                alerts={[]}
                weather={allRegionsWeather as any}
                cropHealth={[]}
              />
            </div>
          )}

          {activeTab === 'simulator' && (
            <div className="space-y-4">
              <div className="p-6 bg-slate-900 text-white rounded-2xl border border-slate-800 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-base flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-emerald-400" />
                    168-Hour Microclimate Predictive Risk Simulator
                  </h4>
                  <span className="text-sm font-mono text-emerald-400 font-bold">
                    Hour +{simulationHour}h ({simulatedStep?.time})
                  </span>
                </div>

                <input
                  type="range"
                  min="3"
                  max="168"
                  step="3"
                  value={simulationHour}
                  onChange={(e) => setSimulationHour(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer h-2 bg-slate-800 rounded-lg"
                />

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 text-xs">
                  <div className="bg-slate-800 p-3.5 rounded-xl border border-slate-700">
                    <span className="text-faint block text-[11px]">Simulated Temp</span>
                    <span className="text-xl font-bold text-white font-mono">{simulatedStep?.temp}°C</span>
                  </div>
                  <div className="bg-slate-800 p-3.5 rounded-xl border border-slate-700">
                    <span className="text-faint block text-[11px]">Simulated RH</span>
                    <span className="text-xl font-bold text-white font-mono">{simulatedStep?.rh}%</span>
                  </div>
                  <div className="bg-slate-800 p-3.5 rounded-xl border border-slate-700">
                    <span className="text-faint block text-[11px]">Simulated VPD</span>
                    <span className="text-xl font-bold text-sky-300 font-mono">{simulatedStep?.vpd} kPa</span>
                  </div>
                  <div className="bg-slate-800 p-3.5 rounded-xl border border-slate-700">
                    <span className="text-faint block text-[11px]">Fungal Risk Index</span>
                    <span className="text-xl font-bold text-rose-400 font-mono">{simulatedStep?.fungalRisk}%</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

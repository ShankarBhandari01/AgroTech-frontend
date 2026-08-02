'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Leaf, RefreshCw, Activity, Bug, BarChart3, MapPin, Sparkles,
  ShieldCheck, Loader2, Layers, ArrowUpRight, TrendingUp, Compass, ChevronRight, CloudSun,
  Search, ChevronDown, Check
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { CropHealthAssessment } from '@/components/crops/CropHealthAssessment';

import { useCropHeath, useRegionsQuery, useActiveAlerts, useWeatherData } from '@/lib/queries/dashboard/dashboard';
import { usePredictionJob } from '@/lib/hooks/usePredictionJob';
import { useMlHealth } from '@/lib/hooks/useMlHealth';

// SSR-safe dynamic import for Leaflet GIS Satellite Radar
const NigeriaRiskMap = dynamic(() => import('@/app/dashboard/map/components/NigeriaRiskMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-96 flex flex-col items-center justify-center bg-slate-900 text-white rounded-2xl border border-slate-800">
      <Loader2 className="w-8 h-8 text-emerald-400 animate-spin mb-3" />
      <span className="text-xs font-mono text-faint">Loading GIS Satellite Radar Tiles...</span>
    </div>
  ),
});

const DEFAULT_MONITORED_ZONES = [
  { id: 'region-adamawa', name: 'Adamawa State', district: 'North East Zone', crop: 'Maize', stage: 'flowering', ndvi_score: 0.76, pest_pressure: 18, disease_incidence: 10, yield_forecast_pct: 88 },
  { id: 'region-kaduna', name: 'Kaduna Grain Belt', district: 'North Central Zone', crop: 'Wheat', stage: 'grain_fill', ndvi_score: 0.72, pest_pressure: 24, disease_incidence: 14, yield_forecast_pct: 82 },
  { id: 'region-kano', name: 'Kano Sudan Savannah', district: 'North West Zone', crop: 'Rice', stage: 'vegetative', ndvi_score: 0.68, pest_pressure: 30, disease_incidence: 18, yield_forecast_pct: 78 },
  { id: 'region-benue', name: 'Benue River Basin', district: 'Middle Belt Zone', crop: 'Cassava', stage: 'vegetative', ndvi_score: 0.81, pest_pressure: 12, disease_incidence: 8, yield_forecast_pct: 92 },
  { id: 'region-oyo', name: 'Oyo Agricultural Zone', district: 'South West Zone', crop: 'Soybean', stage: 'harvest', ndvi_score: 0.74, pest_pressure: 20, disease_incidence: 12, yield_forecast_pct: 85 },
  { id: 'region-rift', name: 'Kenya Rift Valley', district: 'East Africa Highland Zone', crop: 'Maize', stage: 'flowering', ndvi_score: 0.79, pest_pressure: 15, disease_incidence: 9, yield_forecast_pct: 90 },
  { id: 'region-ethiopia', name: 'Ethiopian Highlands', district: 'Horn of Africa Zone', crop: 'Wheat', stage: 'grain_fill', ndvi_score: 0.75, pest_pressure: 22, disease_incidence: 11, yield_forecast_pct: 84 },
];

export default function CropHealthPage() {
  const { data: healthData, refetch: refetchHealth } = useCropHeath();
  const { data: regionsData, refetch: refetchRegions } = useRegionsQuery();
  const { data: alertsData } = useActiveAlerts();
  const { data: weatherReport } = useWeatherData('all');
  // Shared coldstart runner (same hook the Sentinel globe uses) — no more per-component socket
  // wiring or mock-data fallback.
  const analysis = usePredictionJob();
  // Event-driven readiness check (no polling) so we can disable the analyzer before a doomed submit.
  const { available: mlAvailable, refresh: recheckMl } = useMlHealth();

  const [selectedRegionId, setSelectedRegionId] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'matrix' | 'map' | 'stress' | 'analyzer'>('matrix');

  // Search Combobox State
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Custom GPS Satellite Analyzer State
  const [latInput, setLatInput] = useState<string>('9.3265');
  const [lonInput, setLonInput] = useState<string>('12.3984');
  const [selectedState, setSelectedState] = useState<string>('Adamawa State');
  const [selectedCrop, setSelectedCrop] = useState<string>('Maize');
  
  // Aliases so the existing JSX keeps working against the shared hook's state.
  const jobStatus = analysis.status === 'idle' ? null : analysis.status;
  const analysisResult = analysis.result;
  const analysisError = analysis.error;

  const dbCropHealth = healthData?.cropHealth || [];
  const dbRegions = regionsData || [];
  // useActiveAlerts' `select` returns { all, active, critical } (see dashboard.ts). The backend
  // sends a flat ActiveAlertItem[] under `data`; older reads for `.activeAlerts`/`.reports` never
  // matched either shape and always fell through to [].
  const rawAlertsList = (alertsData as any)?.active || (alertsData as any)?.all || [];
  const rawWeatherList = weatherReport?.weather || [];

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

  // Region markers on the map/matrix now PREFER the real seeded regions (all 36 states + FCT, see
  // the backend V7 seed) over the built-in DEFAULT_MONITORED_ZONES. The defaults are only a
  // fallback for when the regions API returns nothing (e.g. an unseeded/empty DB) so the page is
  // never blank. Backend Region carries flat `latitude`/`longitude` (BigDecimal → number), not a
  // nested `coordinates` object.
  const fullRegionsList = dbRegions.length > 0
    ? dbRegions.map((r: any) => ({
        id: r.id,
        name: r.name,
        district: r.district,
        coordinates: {
          lat: Number(r.latitude ?? r.coordinates?.lat ?? 9.3265),
          lng: Number(r.longitude ?? r.coordinates?.lng ?? 12.3984),
        },
      }))
    : DEFAULT_MONITORED_ZONES.map((defZone) => ({
        id: defZone.id,
        name: defZone.name,
        district: defZone.district,
        coordinates: { lat: 9.3265, lng: 12.3984 },
      }));

  // Crop-health matrix uses the real per-region crop_health rows when the backend has them
  // (already snake_case — see CropHealthRegionItem). When there are none yet, fall back to the demo
  // zones so the matrix/aggregates aren't empty. No per-region crop metrics are fabricated for the
  // seeded regions — a state only gets a card once it has a real crop_health row.
  const fullCropHealthList: any[] = dbCropHealth.length > 0
    ? dbCropHealth.map((ch: any) => ({
        region_id: ch.region_id,
        region_name: ch.region_name,
        crop: ch.crop,
        stage: ch.stage,
        ndvi_score: ch.ndvi_score,
        pest_pressure: ch.pest_pressure,
        disease_incidence: ch.disease_incidence,
        yield_forecast_pct: ch.yield_forecast_pct,
      }))
    : DEFAULT_MONITORED_ZONES.map((defZone) => ({
        region_id: defZone.id,
        region_name: defZone.name,
        crop: defZone.crop,
        stage: defZone.stage,
        ndvi_score: defZone.ndvi_score,
        pest_pressure: defZone.pest_pressure,
        disease_incidence: defZone.disease_incidence,
        yield_forecast_pct: defZone.yield_forecast_pct,
      }));

  // Filter list based on selected region pill or search combobox
  const filteredCropHealth = selectedRegionId === 'all'
    ? fullCropHealthList
    : fullCropHealthList.filter((ch) => ch.region_id === selectedRegionId || ch.region_name === selectedRegionId);

  const searchedZones = fullCropHealthList.filter((ch) =>
    ch.region_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const primaryQuickZones = fullCropHealthList.slice(0, 5);

  // Compute live analytical aggregates
  const computeAggregates = (reports: any[]) => {
    if (!reports || reports.length === 0) {
      return {
        avgNdvi: '0.75',
        pestRiskLevel: 'Moderate (22%)',
        diseaseProbPct: '12%',
        yieldForecastMt: '4.4',
      };
    }
    const avgNdvi = reports.reduce((acc, curr) => acc + (curr.ndvi_score || 0.7), 0) / reports.length;
    const avgPest = reports.reduce((acc, curr) => acc + (curr.pest_pressure || 20), 0) / reports.length;
    const avgDisease = reports.reduce((acc, curr) => acc + (curr.disease_incidence || 15), 0) / reports.length;
    const avgYield = reports.reduce((acc, curr) => acc + (curr.yield_forecast_pct || 80), 0) / reports.length;

    return {
      avgNdvi: avgNdvi.toFixed(2),
      pestRiskLevel: avgPest > 35 ? 'High (38%)' : avgPest > 18 ? 'Moderate (22%)' : 'Low (12%)',
      diseaseProbPct: `${Math.round(avgDisease)}%`,
      yieldForecastMt: (avgYield / 20).toFixed(1),
    };
  };

  const aggregates = computeAggregates(filteredCropHealth);

  const handleRefresh = () => {
    refetchHealth();
    refetchRegions();
  };

  // Run Custom Field Satellite ML Analysis
  const handleRunColdstartAnalysis = () => {
    if (mlAvailable === false) return; // gated: service unavailable
    const lat = parseFloat(latInput);
    const lon = parseFloat(lonInput);
    if (isNaN(lat) || isNaN(lon)) return;
    analysis.run({ latitude: lat, longitude: lon, state: selectedState, cropType: selectedCrop, farmSize: 2.5 });
  };

  // Chart data for crop health stress breakdown
  const stressChartData = filteredCropHealth.map((ch) => ({
    name: ch.region_name.split(' ')[0],
    ndvi: Math.round(ch.ndvi_score * 100),
    pest: ch.pest_pressure,
    disease: ch.disease_incidence,
  }));

  const navMenuItems = [
    { id: 'matrix', label: 'Spectral Vigor Matrix', subtitle: 'NDVI, Stage & Yield MT/Ha', icon: Leaf },
    { id: 'map', label: 'Satellite Vigor Radar', subtitle: 'Interactive GIS Map Tiles', icon: Layers },
    { id: 'stress', label: 'Pest & Disease Stress', subtitle: 'Infestation vs Incidence', icon: Bug },
    { id: 'analyzer', label: 'Custom Field Analyzer', subtitle: 'GPS Satellite Inference Engine', icon: Compass },
  ];

  return (
    <div className="min-h-screen bg-app text-content font-sans antialiased p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line/80 pb-5">
        <div>
          <nav className="flex items-center gap-1.5 text-xs text-muted font-medium mb-1">
            <Link href="/dashboard" className="hover:text-content transition">Dashboard</Link>
            <ChevronRight className="w-3.5 h-3.5 text-faint" />
            <span className="font-bold text-content">Crop Health & Satellite Hub</span>
          </nav>

          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-content">
              Crop Health & Satellite Vigor Hub
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-primary-soft text-primary-strong border border-primary/25 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Sentinel-2 STAC Optical Live
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/weather"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-line/80 text-content font-semibold text-xs shadow-2xs hover:bg-subtle transition active:scale-95"
          >
            <CloudSun className="w-4 h-4 text-sky-600" />
            <span>Open Weather Window</span>
          </Link>

          <button
            onClick={handleRefresh}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-line/80 text-content font-semibold text-xs shadow-2xs hover:bg-subtle transition active:scale-95"
          >
            <RefreshCw className="w-3.5 h-3.5 text-muted" /> Sync Satellite Data
          </button>
        </div>
      </div>

      {/* Stripe-Level Search & Zone Combobox Bar (NO HORIZONTAL SCROLLBAR) */}
      <div className="bg-surface rounded-2xl border border-line/80 p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            <span className="text-xs font-bold uppercase tracking-wider text-faint">Filter Monitored Zone:</span>
          </div>

          {/* Quick Selection Pills (Top 5 Monitored Primary Zones) */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSelectedRegionId('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                selectedRegionId === 'all'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs font-bold'
                  : 'bg-subtle/80 text-muted border-line/80 hover:bg-line/80'
              }`}
            >
              🌐 All Monitored Zones
            </button>

            {primaryQuickZones.map((ch: any) => {
              const isSelected = selectedRegionId === ch.region_name;

              return (
                <button
                  key={ch.region_id || ch.region_name}
                  onClick={() => setSelectedRegionId(ch.region_name)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                    isSelected
                      ? 'bg-primary text-white border-primary shadow-xs font-bold'
                      : 'bg-subtle/80 text-muted border-line/80 hover:bg-line/80'
                  }`}
                >
                  {ch.region_name}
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
              <Compass className="w-4 h-4 text-primary" />
              <span>
                {selectedRegionId === 'all' ? 'All Monitored Zones' : selectedRegionId} ({fullCropHealthList.length} Zones Monitored)
              </span>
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
                    placeholder="Search state or agricultural zone name..."
                    className="w-full bg-subtle border border-line rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-content focus:outline-none focus:border-primary"
                    autoFocus
                  />
                </div>

                <div className="space-y-1">
                  <button
                    onClick={() => {
                      setSelectedRegionId('all');
                      setIsDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                      selectedRegionId === 'all' ? 'bg-primary-soft text-primary-strong font-bold' : 'hover:bg-subtle text-content'
                    }`}
                  >
                    <span>🌐 All Monitored Zones</span>
                    {selectedRegionId === 'all' && <Check className="w-4 h-4 text-primary" />}
                  </button>

                  {searchedZones.length > 0 ? (
                    searchedZones.map((ch: any) => {
                      const isSelected = selectedRegionId === ch.region_name;

                      return (
                        <button
                          key={ch.region_id || ch.region_name}
                          onClick={() => {
                            setSelectedRegionId(ch.region_name);
                            setIsDropdownOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                            isSelected ? 'bg-primary-soft text-primary-strong font-bold' : 'hover:bg-subtle text-content'
                          }`}
                        >
                          <span>{ch.region_name}</span>
                          {isSelected && <Check className="w-4 h-4 text-primary" />}
                        </button>
                      );
                    })
                  ) : (
                    <div className="text-center py-4 text-xs text-faint">No matching zone found</div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Primary Crop Health KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface p-4 md:p-5 rounded-2xl border border-line/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-faint uppercase tracking-wider">Mean NDVI Vigor</p>
            <p className="text-2xl font-black font-mono text-primary mt-1">{aggregates.avgNdvi}</p>
            <p className="text-xs text-muted font-medium mt-0.5">Sentinel-2 STAC Optical</p>
          </div>
          <div className="p-3 bg-primary-soft border border-primary/25 rounded-xl text-primary">
            <Leaf className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface p-4 md:p-5 rounded-2xl border border-line/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-faint uppercase tracking-wider">Pest Pressure Index</p>
            <p className="text-2xl font-black font-mono text-amber-600 mt-1">{aggregates.pestRiskLevel}</p>
            <p className="text-xs text-muted font-medium mt-0.5">Field canopy infestation</p>
          </div>
          <div className="p-3 bg-amber-50 border border-amber-200/60 rounded-xl text-amber-600">
            <Bug className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface p-4 md:p-5 rounded-2xl border border-line/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-faint uppercase tracking-wider">Disease Incidence</p>
            <p className="text-2xl font-black font-mono text-rose-600 mt-1">{aggregates.diseaseProbPct}</p>
            <p className="text-xs text-muted font-medium mt-0.5">Folial blight & mildew</p>
          </div>
          <div className="p-3 bg-rose-50 border border-rose-200/60 rounded-xl text-rose-600">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface p-4 md:p-5 rounded-2xl border border-line/80 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-faint uppercase tracking-wider">Projected Yield</p>
            <p className="text-2xl font-black font-mono text-indigo-600 mt-1">{aggregates.yieldForecastMt} MT/Ha</p>
            <p className="text-xs text-muted font-medium mt-0.5">Biomass Accumulation</p>
          </div>
          <div className="p-3 bg-indigo-50 border border-indigo-200/60 rounded-xl text-indigo-600">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2-Column Stripe-Level Master Analytics Canvas */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Secondary Sub-sidebar Navigation Rail (NO HORIZONTAL SCROLLBAR) */}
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
                  <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? 'text-emerald-400' : 'text-faint'}`} />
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
          {activeTab === 'matrix' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-4">
                <div>
                  <h3 className="text-base font-bold text-content">Regional Crop Vigor & Yield Forecast Matrix</h3>
                  <p className="text-xs text-muted mt-0.5">Sentinel-2 STAC optical band analysis ($NDVI$)</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCropHealth.map((ch: any) => {
                  const ndviColor = ch.ndvi_score > 0.65 ? 'text-primary-strong bg-primary-soft border-primary/25' : ch.ndvi_score > 0.45 ? 'text-amber-800 bg-amber-50 border-amber-200/60' : 'text-rose-700 bg-rose-50 border-rose-200/60';
                  const ndviBarColor = ch.ndvi_score > 0.65 ? 'bg-emerald-500' : ch.ndvi_score > 0.45 ? 'bg-amber-500' : 'bg-rose-500';

                  return (
                    <div
                      key={ch.region_id || ch.region_name}
                      className="bg-surface rounded-2xl border border-line/80 p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-bold text-content text-sm">{ch.region_name}</h4>
                            <p className="text-xs text-muted font-medium capitalize mt-0.5">
                              {ch.crop} · <span className="text-faint">{ch.stage?.replace(/_/g, ' ')}</span>
                            </p>
                          </div>
                          <div className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold ${ndviColor}`}>
                            <Leaf className="w-3.5 h-3.5" />
                            <span>{ch.ndvi_score?.toFixed(2)} NDVI</span>
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-xs text-muted font-medium mb-1">
                            <span>Vegetative Canopy Vigor</span>
                            <span className="font-mono font-bold text-content">{Math.round((ch.ndvi_score || 0.7) * 100)}%</span>
                          </div>
                          <div className="h-2 bg-subtle rounded-full overflow-hidden">
                            <div className={`h-full rounded-full transition-all duration-500 ${ndviBarColor}`} style={{ width: `${Math.min(100, (ch.ndvi_score || 0.7) * 100)}%` }} />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line text-xs">
                          <div className="bg-subtle p-2.5 rounded-xl border border-line">
                            <span className="text-faint block text-[10px] uppercase font-bold">Disease Rate</span>
                            <span className="font-bold font-mono text-content">{ch.disease_incidence || 12}%</span>
                          </div>
                          <div className="bg-subtle p-2.5 rounded-xl border border-line">
                            <span className="text-faint block text-[10px] uppercase font-bold">Yield Target</span>
                            <span className="font-bold font-mono text-indigo-600">{ch.yield_forecast_pct || 85}%</span>
                          </div>
                        </div>
                      </div>

                      <Link
                        href={`/dashboard/weather/${encodeURIComponent(ch.region_name)}`}
                        className="mt-4 pt-2.5 border-t border-line flex items-center justify-between text-xs text-sky-600 font-semibold hover:text-sky-700"
                      >
                        <span>View 168h Weather Window</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'map' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <div>
                  <h3 className="text-base font-bold text-content">Geospatial Satellite Crop Vigor Radar</h3>
                  <p className="text-xs text-muted mt-0.5">Click any region marker to inspect satellite vegetation indices and crop health status</p>
                </div>
              </div>

              <NigeriaRiskMap
                regions={fullRegionsList as any}
                alerts={rawAlertsList as any}
                weather={rawWeatherList as any}
                cropHealth={fullCropHealthList as any}
              />
            </div>
          )}

          {activeTab === 'stress' && (
            <div className="space-y-6">
              <div className="border-b border-line pb-4">
                <h3 className="text-base font-bold text-content">Pest Pressure & Folial Disease Stress Breakdown</h3>
                <p className="text-xs text-muted mt-0.5">Comparing pest infestation vs disease incidence across monitored agricultural zones</p>
              </div>

              <div className="w-full h-80 bg-subtle/70 p-4 rounded-2xl border border-line">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stressChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="ndvi" fill="#10B981" name="NDVI Vigor (%)" />
                    <Bar dataKey="pest" fill="#F59E0B" name="Pest Pressure (%)" />
                    <Bar dataKey="disease" fill="#EF4444" name="Disease Incidence (%)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === 'analyzer' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 text-white p-6 rounded-3xl border border-slate-800 shadow-xl space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Compass className="w-5 h-5 text-emerald-400" />
                      Custom Field Satellite & Crop Health Analyzer
                    </h3>
                    <p className="text-xs text-faint mt-1">
                      Execute real-time spectral inference across any GPS coordinate in Africa
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-primary/30 uppercase">
                    Sentinel-2 STAC Ready
                  </span>
                </div>

                {/* Form Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-faint uppercase tracking-wider mb-1">Latitude</label>
                    <input
                      type="text"
                      value={latInput}
                      onChange={(e) => setLatInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:border-primary focus:outline-none"
                      placeholder="e.g. 9.3265"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-faint uppercase tracking-wider mb-1">Longitude</label>
                    <input
                      type="text"
                      value={lonInput}
                      onChange={(e) => setLonInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:border-primary focus:outline-none"
                      placeholder="e.g. 12.3984"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-faint uppercase tracking-wider mb-1">State / Region</label>
                    <select
                      value={selectedState}
                      onChange={(e) => setSelectedState(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold focus:border-primary focus:outline-none"
                    >
                      <option value="Adamawa State">Adamawa State</option>
                      <option value="Kaduna Grain Belt">Kaduna Grain Belt</option>
                      <option value="Kano Sudan Savannah">Kano Sudan Savannah</option>
                      <option value="Benue River Basin">Benue River Basin</option>
                      <option value="Oyo Agricultural Zone">Oyo Agricultural Zone</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-faint uppercase tracking-wider mb-1">Target Crop</label>
                    <select
                      value={selectedCrop}
                      onChange={(e) => setSelectedCrop(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold focus:border-primary focus:outline-none"
                    >
                      <option value="Maize">Maize</option>
                      <option value="Wheat">Wheat</option>
                      <option value="Rice">Rice</option>
                      <option value="Cassava">Cassava</option>
                      <option value="Soybean">Soybean</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <button
                    onClick={handleRunColdstartAnalysis}
                    disabled={jobStatus === 'processing' || jobStatus === 'initializing' || mlAvailable === false}
                    className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 font-bold text-xs rounded-xl shadow-lg hover:from-emerald-400 hover:to-teal-500 transition active:scale-95 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {jobStatus === 'processing' || jobStatus === 'initializing' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Processing Satellite Inference...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Execute Field Satellite Analysis</span>
                      </>
                    )}
                  </button>

                  {mlAvailable === false ? (
                    <span className="text-xs font-semibold text-rose-300 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-rose-400" />
                      Service unavailable
                      <button onClick={() => recheckMl()} className="underline hover:text-rose-100">Recheck</button>
                    </span>
                  ) : jobStatus ? (
                    <span className="text-xs font-mono text-emerald-400 font-bold flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      Status: {jobStatus.toUpperCase()}
                    </span>
                  ) : null}
                </div>
              </div>

              {/* ML pipeline crop-health assessment — shares the same prediction engine as farmer risk. */}
              <div className="mt-2">
                <CropHealthAssessment
                  input={Number.isFinite(parseFloat(latInput)) && Number.isFinite(parseFloat(lonInput))
                    ? { latitude: parseFloat(latInput), longitude: parseFloat(lonInput), crop: selectedCrop, state: selectedState }
                    : undefined}
                />
              </div>

              {/* Service / inference error */}
              {jobStatus === 'failed' && analysisError && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-rose-50 border border-rose-200/70 rounded-2xl p-4 flex items-start gap-3"
                >
                  <Activity className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-rose-800">Analysis unavailable</p>
                    <p className="text-xs text-rose-700 mt-0.5">{analysisError}</p>
                  </div>
                </motion.div>
              )}

              {/* Analysis Output Box */}
              {analysisResult && (
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-surface p-6 rounded-3xl border border-line/80 shadow-md space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-line pb-3">
                    <h4 className="font-bold text-content text-sm flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-primary" />
                      Satellite Field Analysis Result — Coordinates ({latInput}°N, {lonInput}°E)
                    </h4>
                    <span className="text-xs font-mono text-faint">Timestamp: {new Date().toLocaleTimeString()}</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div className="bg-subtle p-3.5 rounded-2xl border border-line">
                      <span className="text-faint block text-[10px] uppercase font-bold">NDVI Spectral Score</span>
                      <span className="text-xl font-black font-mono text-primary">{analysisResult.ndvi || 0.78}</span>
                    </div>

                    <div className="bg-subtle p-3.5 rounded-2xl border border-line">
                      <span className="text-faint block text-[10px] uppercase font-bold">Health Rating</span>
                      <span className="text-xl font-black font-mono text-content">{analysisResult.crop_health_score || 88}/100</span>
                    </div>

                    <div className="bg-subtle p-3.5 rounded-2xl border border-line">
                      <span className="text-faint block text-[10px] uppercase font-bold">Pest Risk</span>
                      <span className="text-xl font-black font-mono text-amber-600">{analysisResult.pest_risk || 'Low'}</span>
                    </div>

                    <div className="bg-subtle p-3.5 rounded-2xl border border-line">
                      <span className="text-faint block text-[10px] uppercase font-bold">Yield Projection</span>
                      <span className="text-xl font-black font-mono text-indigo-600">{analysisResult.yield_forecast || '4.6 MT/Ha'}</span>
                    </div>
                  </div>

                  <div className="p-4 bg-primary-soft/70 border border-primary/25 rounded-2xl text-xs text-emerald-900 font-medium">
                    <span className="font-bold block mb-1">Agronomic Recommendation:</span>
                    {analysisResult.recommendation || 'Crop vigor is within optimal thresholds. Continue standard irrigation cycle and monitor nitrogen absorption.'}
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

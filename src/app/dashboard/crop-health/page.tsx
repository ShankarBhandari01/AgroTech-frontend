"use client";

import { Leaf, RefreshCcw, Activity, Bug, BarChart } from "lucide-react";

import dynamic from "next/dynamic";

// Dynamically import MapWidget with SSR disabled since Leaflet requires window
const MapWidget = dynamic(() => import("@/components/MapWidget"), { 
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-stone-100 rounded-xl">
      <RefreshCcw className="w-6 h-6 text-stone-400 animate-spin" />
    </div>
  )
});

import { useCropHeath, useRegionsQuery } from "@/lib/queries/dashboard/dashboard";

export default function CropHealthPage() {
  const { data: healthData, isLoading: loadingHealth, refetch: refetchHealth } = useCropHeath();
  const { data: regionsData, isLoading: loadingRegions, refetch: refetchRegions } = useRegionsQuery();

  const loading = loadingHealth || loadingRegions;
  
  const computeAggregates = (healthReports: any[]) => {
    if (!healthReports || healthReports.length === 0) return null;
    const avgNdvi = healthReports.reduce((acc, curr) => acc + curr.ndvi_score, 0) / healthReports.length;
    const avgPest = healthReports.reduce((acc, curr) => acc + curr.pest_pressure, 0) / healthReports.length;
    const avgDisease = healthReports.reduce((acc, curr) => acc + curr.disease_incidence, 0) / healthReports.length;
    const avgYield = healthReports.reduce((acc, curr) => acc + curr.yield_forecast_pct, 0) / healthReports.length;

    return {
      average_ndvi: avgNdvi.toFixed(2),
      pest_risk_level: avgPest > 30 ? "High" : avgPest > 15 ? "Medium" : "Low",
      disease_probability: avgDisease / 100, // as a decimal 
      yield_forecast_mt_ha: (avgYield / 20).toFixed(1) // mock conversion
    };
  };

  const data: any = healthData?.cropHealth ? computeAggregates(healthData.cropHealth) : {
    average_ndvi: 0.72,
    pest_risk_level: "Medium",
    disease_probability: 0.15,
    yield_forecast_mt_ha: 4.2
  };

  const regions = regionsData || [];

  const handleRefresh = () => {
    refetchHealth();
    refetchRegions();
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-stone-500 text-sm">
          Real-time NDVI analysis, pest pressure tracking, and yield forecasting across monitored regions.
        </p>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-stone-200 rounded-lg text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50 transition"
        >
          <RefreshCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </button>
      </div>

      {!data && loading ? (
        <div className="flex justify-center items-center h-64">
          <RefreshCcw className="w-8 h-8 text-green-600 animate-spin" />
        </div>
      ) : data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-green-100 rounded-lg">
                <Activity className="w-5 h-5 text-green-700" />
              </div>
              <h3 className="font-semibold text-stone-700 text-sm sm:text-base">Average NDVI</h3>
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-stone-900 mt-4">{data.average_ndvi}</p>
            <p className="text-xs sm:text-sm text-green-600 mt-1 font-medium">+0.05 from last week</p>
          </div>

          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Bug className="w-5 h-5 text-orange-700" />
              </div>
              <h3 className="font-semibold text-stone-700 text-sm sm:text-base">Pest Pressure</h3>
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-stone-900 mt-4">{data.pest_risk_level}</p>
            <p className="text-xs sm:text-sm text-stone-500 mt-1 font-medium">Monitoring required in Zone B</p>
          </div>

          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <Leaf className="w-5 h-5 text-red-700" />
              </div>
              <h3 className="font-semibold text-stone-700 text-sm sm:text-base">Disease Incidence</h3>
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-stone-900 mt-4">{(data.disease_probability * 100).toFixed(1)}%</p>
            <p className="text-xs sm:text-sm text-red-600 mt-1 font-medium">High risk of Blight detected</p>
          </div>

          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BarChart className="w-5 h-5 text-blue-700" />
              </div>
              <h3 className="font-semibold text-stone-700 text-sm sm:text-base">Yield Forecast</h3>
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-stone-900 mt-4">{data.yield_forecast_mt_ha} MT/ha</p>
            <p className="text-xs sm:text-sm text-stone-500 mt-1 font-medium">Estimated end-of-season yield</p>
          </div>
        </div>
      ) : null}

      <div className="mt-8 bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-sm">
        <h3 className="text-lg font-semibold text-stone-800 mb-4">Regional Interactive Map</h3>
        <div className="h-80 sm:h-96 bg-stone-100 rounded-xl relative">
          <MapWidget regions={regions} />
        </div>
      </div>
    </div>
  );
}

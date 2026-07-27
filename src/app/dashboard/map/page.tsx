import { Suspense } from 'react';
import { getServerDashboardApi } from '@/lib/server/api';
import { regions as mockRegions } from '@/lib/data';
import NigeriaRiskMap from './components/NigeriaRiskMap';

export default async function MapPage() {
  const api = await getServerDashboardApi();
  
  // Fetch all map-related data concurrently
  let regions = [], alertsReport = null, weatherReport = null, cropHealthReport = null;
  try {
    const data = await Promise.all([
      api.getRegions(),
      api.getActiveAlerts(),
      api.getWeatherData(),
      api.getCropHealth()
    ]);
    regions = data[0];
    alertsReport = data[1];
    weatherReport = data[2];
    cropHealthReport = data[3];
  } catch (e: any) {
    console.warn("Could not load map data (likely permission denied):", e.message);
  }

  const activeAlerts = alertsReport?.activeAlerts?.filter(
    (a: any) => a.status === "active" || a.status === "acknowledged"
  ) || [];

  return (
    <div className="min-h-screen bg-stone-50 p-6">
      <Suspense fallback={
        <div className="flex items-center justify-center h-[calc(100vh-120px)] bg-white rounded-xl border border-stone-200">
          <div className="animate-pulse flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-stone-200 border-t-forest-600 rounded-full animate-spin mb-4" />
            <div className="text-stone-500 font-medium">Loading geospatial data...</div>
          </div>
        </div>
      }>
        <NigeriaRiskMap 
          regions={regions && regions.length > 0 ? regions : mockRegions}
          alerts={activeAlerts}
          weather={weatherReport?.weather || []}
          cropHealth={cropHealthReport?.cropHealth || []}
        />
      </Suspense>
    </div>
  );
}

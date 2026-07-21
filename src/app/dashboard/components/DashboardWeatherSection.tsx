import { getServerDashboardApi } from '@/lib/server/api';
import WeatherWidget from '@/components/WeatherWidget';

export default async function DashboardWeatherSection() {
  const api = await getServerDashboardApi();
  let weatherData;
  try {
    weatherData = await api.getWeatherData('south-uk'); // fallback default region
  } catch (e) {
    return null;
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-3 gap-2">
        <h2 className="section-title text-base md:text-lg">Weather Conditions — Today</h2>
        <span className="text-xs text-stone-400">All 6 monitoring regions</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {weatherData?.weather?.map(wd => (
          <WeatherWidget key={wd.region_id} data={wd} regionNameOverride={wd.region_name} />
        ))}
      </div>
    </div>
  );
}

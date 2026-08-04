import { getServerDashboardApi } from '@/lib/server/api';
import RegionalWeatherDedicatedClient from './components/RegionalWeatherDedicatedClient';

export default async function WeatherPage() {
  const api = await getServerDashboardApi();
  let rawData: any = null;
  try {
    rawData = await api.getWeatherData();
  } catch (e) {
    // Graceful fallback
  }

  const weatherList: any[] = Array.isArray(rawData)
    ? rawData
    : Array.isArray(rawData?.weather)
      ? rawData.weather
      : [];

  return (
    <RegionalWeatherDedicatedClient
      currentRegionWeather={weatherList[0] || null}
      allRegionsWeather={weatherList}
    />
  );
}

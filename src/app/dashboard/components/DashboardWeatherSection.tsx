import { getServerDashboardApi } from '@/lib/server/api';
import DashboardWeatherClient from './DashboardWeatherClient';

export default async function DashboardWeatherSection() {
  const api = await getServerDashboardApi();
  let rawData: any = null;
  try {
    rawData = await api.getWeatherData();
  } catch (e) {
    return null;
  }

  // Safely extract weather array from any nested structure
  const weatherList: any[] = Array.isArray(rawData)
    ? rawData
    : Array.isArray(rawData?.weather)
      ? rawData.weather
      : Array.isArray(rawData?.weather?.weather)
        ? rawData.weather.weather
        : Array.isArray(rawData?.weatherData)
          ? rawData.weatherData
          : [];

  if (!weatherList || weatherList.length === 0) {
    return null;
  }

  return <DashboardWeatherClient weatherList={weatherList} />;
}

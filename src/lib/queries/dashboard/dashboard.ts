import { useQuery } from "@tanstack/react-query";
import { getDashboardApiService } from "@/lib/services";
import { DashboardStatsReports } from "@/types";
import { QueryConfig } from "../types";
import { queryKeys } from "../query-keys";

export function useDashboardStats(config?: QueryConfig<DashboardStatsReports>) {
  return useQuery({
    queryKey: queryKeys.dashboard.stats(),
    queryFn: async () => {
      const api = getDashboardApiService();
      const response = await api.getDashboardStatsReports();
      return response;
    },
    placeholderData: (previousData) => previousData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...config,
  });
}

export function useWeatherData(regionId?: string, config?: QueryConfig) {
  return useQuery({
    queryKey: queryKeys.dashboard.weather(),
    queryFn: async () => {
      const api = getDashboardApiService();
      const response = await api.getWeatherData(regionId);
      return response;
    },
    placeholderData: (previousData) => previousData,
    enabled: !!regionId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    ...config,
  });
}
export function useCropHeath(config?: QueryConfig) {
  return useQuery({
    queryKey: queryKeys.dashboard.crop_heath(),
    queryFn: async () => {
      const api = getDashboardApiService();
      const response = await api.getCropHealth();
      return response;
    },
    placeholderData: (previousData) => previousData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...config,
  });
}
export function useActiveAlerts(config?: QueryConfig) {
  return useQuery({
    queryKey: queryKeys.alerts.list(),
    queryFn: async () => {
      const api = getDashboardApiService();
      const response = await api.getActiveAlerts();
      return response;
    },
    select: (alerts) => ({
      all: alerts,
      active: alerts.filter(
        (a) => a.status === "active" || a.status === "acknowledged",
      ),
      critical: alerts.filter(
        (a) => a.level === "critical" && a.status === "active",
      ),
    }),
    placeholderData: (previousData) => previousData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...config,
  });
}
export function useCurrentIntervention(config?: QueryConfig) {
  return useQuery({
    queryKey: queryKeys.dashboard.current_intervention(),
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getCurrentIntervention();
    },
    placeholderData: (previousData) => previousData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...config,
  });
}

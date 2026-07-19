import { useQuery } from "@tanstack/react-query";
import { getDashboardApiService } from "@/lib/services";
import {
  ActiveAlertsReports,
  ActiveAlertsView,
  CropHealthReports,
  CurrentInterventions,
  DashboardStatsReports,
  WeatherReports,
} from "@/types";
import { QueryConfig } from "../types";
import { queryKeys } from "../query-keys";

export function useDashboardStats(
  config?: QueryConfig<DashboardStatsReports, Error>,
) {
  return useQuery<DashboardStatsReports, Error>({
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

export function useWeatherData(
  regionId?: string,
  config?: QueryConfig<WeatherReports, Error>,
) {
  return useQuery<WeatherReports, Error>({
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
export function useCropHeath(config?: QueryConfig<CropHealthReports, Error>) {
  return useQuery<CropHealthReports, Error>({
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
export function useActiveAlerts(
  config?: QueryConfig<ActiveAlertsReports, Error, ActiveAlertsView>,
) {
  return useQuery<ActiveAlertsReports, Error, ActiveAlertsView>({
    queryKey: queryKeys.alerts.list(),
    queryFn: async (): Promise<ActiveAlertsReports> => {
      const api = getDashboardApiService();
      const response = await api.getActiveAlerts();
      return response;
    },
    select: (alerts): ActiveAlertsView => ({
      all: alerts.activeAlerts,
      active: alerts.activeAlerts.filter(
        (a) => a.status === "active" || a.status === "acknowledged",
      ),
      critical: alerts.activeAlerts.filter(
        (a) => a.level === "critical" && a.status === "active",
      ),
    }),
    placeholderData: (previousData) => previousData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...config,
  });
}
export function useCurrentIntervention(
  config?: QueryConfig<CurrentInterventions, Error>,
) {
  return useQuery<CurrentInterventions, Error>({
    queryKey: queryKeys.dashboard.current_intervention(),
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getCurrentIntervention();
    },
    placeholderData: (previousData: any) => previousData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...config,
  });
}
export function useRegionsQuery(config?: QueryConfig<any[], Error>) {
  return useQuery<any[], Error>({
    queryKey: [...queryKeys.dashboard.all, "regions"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getRegions();
    },
    placeholderData: (previousData) => previousData,
    staleTime: 5 * 60 * 1000,
    ...config,
  });
}

export function useActiveSessionsQuery(config?: QueryConfig<any[], Error>) {
  return useQuery<any[], Error>({
    queryKey: ["admin", "sessions"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getActiveSessions();
    },
    ...config,
  });
}

import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useRevokeSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (userId: string) => {
      const api = getDashboardApiService();
      await api.revokeSession(userId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "sessions"] });
    },
  });
}

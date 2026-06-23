import { error } from "next/dist/build/output/log";
import {
  useDashboardStats,
  useWeatherData,
  useCropHeath,
  useActiveAlerts,
  useCurrentIntervention,
} from "../lib/queries/dashboard/dashboard";

export function useDashboardData(regionId: string) {
  const dashboardQuery = useDashboardStats();
  const weatherQuery = useWeatherData(regionId);
  const cropHealthQuery = useCropHeath();
  const alertsQuery = useActiveAlerts();
  const currentInterventionQuery = useCurrentIntervention();

  // Overall loading
  const isLoading =
    dashboardQuery.isLoading ||
    weatherQuery.isLoading ||
    cropHealthQuery.isLoading ||
    alertsQuery.isLoading ||
    currentInterventionQuery.isLoading;

  // Background refetching
  const isFetching =
    dashboardQuery.isFetching ||
    weatherQuery.isFetching ||
    cropHealthQuery.isFetching ||
    alertsQuery.isFetching ||
    currentInterventionQuery.isFetching;

  // True only when every query succeeded
  const isSuccess =
    dashboardQuery.isSuccess &&
    weatherQuery.isSuccess &&
    cropHealthQuery.isSuccess &&
    alertsQuery.isSuccess &&
    currentInterventionQuery.isSuccess;

  // Did at least one query fail?
  const hasAnyError =
    dashboardQuery.isError ||
    weatherQuery.isError ||
    cropHealthQuery.isError ||
    alertsQuery.isError ||
    currentInterventionQuery.isError;

  return {
    isLoading,
    isFetching,
    isSuccess,
    hasAnyError,

    stats: {
      data: dashboardQuery.data,
      isLoading: dashboardQuery.isLoading,
      isFetching: dashboardQuery.isFetching,
      error: dashboardQuery.error,
      refetch: dashboardQuery.refetch,
    },

    weather: {
      data: weatherQuery.data,
      isLoading: weatherQuery.isLoading,
      isFetching: weatherQuery.isFetching,
      error: weatherQuery.error,
      refetch: weatherQuery.refetch,
    },

    cropHealth: {
      data: cropHealthQuery.data,
      isLoading: cropHealthQuery.isLoading,
      isFetching: cropHealthQuery.isFetching,
      error: cropHealthQuery.error,
      refetch: cropHealthQuery.refetch,
    },

    alerts: {
      data: alertsQuery.data,
      isLoading: alertsQuery.isLoading,
      isFetching: alertsQuery.isFetching,
      error: alertsQuery.error,
      refetch: alertsQuery.refetch,
    },

    currentIntervention: {
      data: currentInterventionQuery.data,
      isLoading: currentInterventionQuery.isLoading,
      isFetching: currentInterventionQuery.isFetching,
      error: currentInterventionQuery.error,
      refetch: currentInterventionQuery.refetch,
    },
  };
}

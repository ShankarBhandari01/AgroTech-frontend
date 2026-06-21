/**
 * Dashboard Query Hooks (Example)
 * Demonstrates how to extend the query pattern to other resources
 *
 * To use this in your project:
 * 1. Create a DashboardApiService in src/lib/services/dashboard-api.service.ts
 * 2. Export from src/lib/services/index.ts
 * 3. Uncomment the dashboard section in query-keys.ts
 * 4. Use these hooks in your dashboard components
 */

// import { useQuery } from "@tanstack/react-query";
// import { getDashboardApiService } from "@/lib/services";
// import { DashboardStats } from "@/types";
// import { QueryConfig } from "./types";
// import { queryKeys } from "./query-keys";

// export function useDashboardStats(config?: QueryConfig<DashboardStats>) {
//   return useQuery({
//     queryKey: queryKeys.dashboard.stats(),
//     queryFn: async () => {
//       const api = getDashboardApiService();
//       const response = await api.getStats();
//       return response;
//     },
//     staleTime: 5 * 60 * 1000, // 5 minutes
//     ...config,
//   });
// }

// export function useWeatherData(regionId: string, config?: QueryConfig) {
//   return useQuery({
//     queryKey: queryKeys.dashboard.weather(),
//     queryFn: async () => {
//       const api = getDashboardApiService();
//       return api.getWeatherData(regionId);
//     },
//     enabled: !!regionId,
//     staleTime: 10 * 60 * 1000, // 10 minutes
//     ...config,
//   });
// }

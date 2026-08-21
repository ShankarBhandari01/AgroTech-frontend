import { useQuery } from "@tanstack/react-query";
import { getDashboardApiService } from "@/lib/services";
import type { UserStats } from "@/lib/services/dashboard-api.service";
import type { UserActivity } from "@/lib/activity/describe-activity";
import { ActiveAlertsView, ExtensionWorkerReportItem, InterventionItem } from "@/types";
import { QueryConfig } from "../types";
import { queryKeys } from "../query-keys";

// Several queries below are still typed `any` because the Kotlin backend's response shapes
// (DashboardStats, TodayWeatherSummary, CropHealthMetrics — see agri-saas-kotlin-backend's
// modules/dashboard/usecase/*.kt) use different field names than this file's old Nest-shaped
// types, which were removed.
//
// The reports pair is done: useInterventionsReportQuery and useExtensionWorkersReportQuery are
// typed against InterventionItem / ExtensionWorkerReportItem, which mirror the Kotlin DTOs
// field for field. That was not cosmetic — the reports table had been reading `region_name`,
// `worker_name`, `active_cases` and `scheduled_date` off camelCase payloads, so three columns
// rendered blank and the caseload chart drew every bar at zero. `any` is what let it happen,
// so type the shape when you fix the next one rather than after.

export function useDashboardStats(config?: QueryConfig<any, Error>) {
  return useQuery<any, Error>({
    queryKey: queryKeys.dashboard.stats(),
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getDashboardStatsReports();
    },
    placeholderData: (previousData: any) => previousData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...config,
  });
}

export function useWeatherData(
  regionId?: string,
  config?: QueryConfig<any, Error>,
) {
  return useQuery<any, Error>({
    queryKey: queryKeys.dashboard.weather(),
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getWeatherData(regionId);
    },
    placeholderData: (previousData: any) => previousData,
    enabled: !!regionId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    ...config,
  });
}
export function useCropHeath(config?: QueryConfig<any, Error>) {
  return useQuery<any, Error>({
    queryKey: queryKeys.dashboard.crop_heath(),
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getCropHealth();
    },
    placeholderData: (previousData: any) => previousData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...config,
  });
}
export function useActiveAlerts(
  config?: QueryConfig<any, Error, ActiveAlertsView>,
) {
  return useQuery<any, Error, ActiveAlertsView>({
    queryKey: queryKeys.alerts.list(),
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getActiveAlerts();
    },
    // Backend returns a flat ActiveAlertItem[] (id, alertType, severity, message, location) under
    // `data` directly — not the old {activeAlerts: Alert[]} wrapper with level/status/etc. fields.
    // This just guards against a crash (`.activeAlerts` on an array is undefined, and the old code
    // called `.filter()` on that); the active/critical splits below can't be computed correctly
    // until this is wired to the real field names (no `status`/`level` exist on ActiveAlertItem).
    select: (alerts): ActiveAlertsView => {
      const list = Array.isArray(alerts) ? alerts : (alerts?.activeAlerts ?? []);
      return { all: list, active: list, critical: [] };
    },
    placeholderData: (previousData: any) => previousData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...config,
  });
}
export function useCurrentIntervention(config?: QueryConfig<any, Error>) {
  return useQuery<any, Error>({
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
    placeholderData: (previousData: any) => previousData,
    staleTime: 5 * 60 * 1000,
    ...config,
  });
}

export function useSpecialtiesQuery(config?: QueryConfig<any[], Error>) {
  return useQuery<any[], Error>({
    queryKey: ["admin", "specialties"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getSpecialties();
    },
    placeholderData: (previousData: any) => previousData,
    staleTime: 5 * 60 * 1000,
    ...config,
  });
}

export function useCreateRegionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const api = getDashboardApiService();
      return await api.createRegion(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.dashboard.all, "regions"] });
    },
  });
}

export function useUpdateRegionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const api = getDashboardApiService();
      return await api.updateRegion(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.dashboard.all, "regions"] });
    },
  });
}

export function useDeleteRegionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const api = getDashboardApiService();
      return await api.deleteRegion(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.dashboard.all, "regions"] });
    },
  });
}

export function useCreateSpecialtyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const api = getDashboardApiService();
      return await api.createSpecialty(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "specialties"] });
    },
  });
}

export function useUpdateSpecialtyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const api = getDashboardApiService();
      return await api.updateSpecialty(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "specialties"] });
    },
  });
}

export function useDeleteSpecialtyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const api = getDashboardApiService();
      return await api.deleteSpecialty(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "specialties"] });
    },
  });
}

export function useCropsQuery(config?: QueryConfig<any[], Error>) {
  return useQuery<any[], Error>({
    queryKey: ["admin", "crops"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getCrops();
    },
    placeholderData: (previousData: any) => previousData,
    staleTime: 5 * 60 * 1000,
    ...config,
  });
}

export function useTenantsManageQuery(
  status?: string,
  type?: string,
  page = 1,
  limit = 10,
  search?: string,
  config?: QueryConfig<{ data: any[]; pagination: any }, Error>
) {
  return useQuery<{ data: any[]; pagination: any }, Error>({
    queryKey: ["admin", "tenants-manage", { status, type, page, limit, search }],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getTenantsManage(status, type, page, limit, search);
    },
    placeholderData: (previousData: any) => previousData,
    staleTime: 30 * 1000,
    ...config,
  });
}

export function useCreateTenantMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name: string; slug?: string; type: string; email?: string; location?: string }) => {
      const api = getDashboardApiService();
      return await api.createTenant(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "tenants-manage"] });
      queryClient.invalidateQueries({ queryKey: [...queryKeys.dashboard.all, "tenants"] });
    },
  });
}

export function useUpdateTenantMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { name?: string; slug?: string; type?: string; email?: string; location?: string } }) => {
      const api = getDashboardApiService();
      return await api.updateTenant(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "tenants-manage"] });
    },
  });
}

export function useUpdateTenantStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const api = getDashboardApiService();
      return await api.updateTenantStatus(id, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "tenants-manage"] });
    },
  });
}

export function useDeleteTenantMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const api = getDashboardApiService();
      return await api.deleteTenant(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "tenants-manage"] });
    },
  });
}

export function useActiveSessionsQuery(config?: QueryConfig<any[], Error>) {
  return useQuery<any[], Error>({
    queryKey: ["admin", "sessions"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getActiveSessions();
    },
    refetchInterval: (query) => (query.state.error ? false : 15000),
    ...config,
  });
}

export function useUserStatsQuery(config?: QueryConfig<UserStats, Error>) {
  return useQuery<UserStats, Error>({
    queryKey: ["admin", "user-stats"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getUserStats();
    },
    ...config,
  });
}

export function useOnlineUsersQuery(config?: QueryConfig<string[], Error>) {
  return useQuery<string[], Error>({
    queryKey: ["admin", "online"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getOnlineUsers();
    },
    refetchInterval: (query) => (query.state.error ? false : 15000),
    ...config,
  });
}

// ---- Field tracking ---------------------------------------------------------------------

// Live positions go stale server-side after 5 minutes, so a 10s poll is well inside the window
// while staying cheap: each call is one Redis GEO read, no database work.
export function useLiveFieldPositionsQuery(config?: QueryConfig<any[], Error>) {
  return useQuery<any[], Error>({
    queryKey: ["admin", "field", "live"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getLiveFieldPositions();
    },
    refetchInterval: (query) => (query.state.error ? false : 10000),
    ...config,
  });
}

export interface FieldShiftFilters {
  from?: string; to?: string; openOnly?: boolean; minMinutes?: number;
  search?: string; page?: number; limit?: number;
}

// Keeps previous data while a filter changes so the table does not blink back to a skeleton on
// every keystroke of the search box.
export function useFieldShiftsQuery(filters: FieldShiftFilters, config?: QueryConfig<any, Error>) {
  return useQuery<any, Error>({
    queryKey: ["admin", "field", "shifts", filters],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getFieldShifts(filters);
    },
    placeholderData: (prev: any) => prev,
    ...config,
  });
}

export function useWorkerTrailQuery(userId: string | null, from?: string, to?: string, config?: QueryConfig<any[], Error>) {
  return useQuery<any[], Error>({
    queryKey: ["admin", "field", "trail", userId, from, to],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getWorkerTrail(userId as string, from, to);
    },
    // Every fetch of someone's trail writes an audit row server-side, so this must never fire
    // speculatively — only when an admin has actually chosen a worker to inspect.
    enabled: !!userId,
    ...config,
  });
}

export function useCurrentShiftQuery(config?: QueryConfig<any, Error>) {
  return useQuery<any, Error>({
    queryKey: ["field", "shift", "current"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.currentShift();
    },
    ...config,
  });
}

export function useShiftMutation() {
  const queryClient = useQueryClient();
  return useMutation<any, Error, { action: 'start' | 'stop' }>({
    mutationFn: async ({ action }) => {
      const api = getDashboardApiService();
      return action === 'start' ? await api.startShift() : await api.stopShift();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["field", "shift", "current"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "field", "live"] });
    },
  });
}

// Presence keys carry a 90s TTL refreshed by a 30s WebSocket heartbeat, so a user drops off within
// ~90s of losing their connection. Polling on the same cadence as the dot keeps the list honest.
export function useOnlineUserDetailsQuery(config?: QueryConfig<any[], Error>) {
  return useQuery<any[], Error>({
    queryKey: ["admin", "online", "details"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getOnlineUserDetails();
    },
    refetchInterval: (query) => (query.state.error ? false : 15000),
    ...config,
  });
}

import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useAdminRevokeSessionMutation() {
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

// --- User Management Hooks ---

export function useUsersQuery(status?: string, role?: string, page = 1, limit = 10, search?: string, sortBy?: string, minRisk?: number, verificationStatus?: string, config?: QueryConfig<{ data: any[], pagination: any }, Error>) {
  return useQuery<{ data: any[], pagination: any }, Error>({
    queryKey: ["admin", "users", status, role, page, limit, search, sortBy, minRisk, verificationStatus],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getUsers(status, role, page, limit, search, sortBy, minRisk, verificationStatus);
    },
    ...config,
  });
}

export function useTenantsQuery(config?: QueryConfig<{ id: string, name: string }[], Error>) {
  return useQuery<{ id: string, name: string }[], Error>({
    queryKey: ["admin", "tenants"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getTenants();
    },
    ...config,
  });
}

export function useRankedFarmersQuery(lga?: string, status?: string, page = 1, limit = 10, isHighRisk?: boolean, createdBy?: string, config?: QueryConfig<{ data: any[], pagination: any }, Error>) {
  return useQuery<{ data: any[], pagination: any }, Error>({
    queryKey: ["admin", "farmers", "ranked", lga, status, page, limit, isHighRisk, createdBy],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getRankedFarmers(lga, status, page, limit, isHighRisk, createdBy);
    },
    ...config,
  });
}

/**
 * The same endpoint the User Management profile reads, so the review screen shows the same facts
 * about a farmer rather than a second, thinner version of them — reference number, residential
 * address, every profile field and every farm.
 *
 * `retry: false` because the interesting failure is a 403: this page is gated on farmers:review,
 * while the detail route wants users:read or farmers:read. A reviewer who holds only the former
 * should see the list row's fields, not a spinner retrying a refusal.
 */
export function useUserDetailQuery(userId?: string | null, config?: QueryConfig<any, Error>) {
  return useQuery<any, Error>({
    queryKey: ["user-detail", userId],
    queryFn: async () => {
      if (!userId) return null;
      return await getDashboardApiService().getUserDetail(userId);
    },
    enabled: !!userId,
    retry: false,
    staleTime: 60 * 1000,
    ...config,
  });
}

export function useReviewFarmerMutation() {
  const queryClient = useQueryClient();
  return useMutation<any, Error, { id: string; status: 'APPROVED' | 'REJECTED'; reason?: string }>({
    mutationFn: async ({ id, status, reason }) => {
      const api = getDashboardApiService();
      return await api.reviewFarmer(id, status, reason);
    },
    onSuccess: () => {
      // A review decision flips both verification AND account status, and the pending-review count,
      // so refresh the directory list and the stat cards alongside the ranked-farmers view.
      queryClient.invalidateQueries({ queryKey: ["admin", "farmers", "ranked"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "user-stats"] });
    },
  });
}

export function useRolesQuery(config?: QueryConfig<any[], Error>) {
  return useQuery<any[], Error>({
    queryKey: ["admin", "roles"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getRoles();
    },
    ...config,
  });
}

export function useCreateRoleMutation(
  config?: any
) {
  const queryClient = useQueryClient();
  return useMutation<any, Error, { name: string; description?: string }>({
    mutationFn: async (data) => {
      const api = getDashboardApiService();
      return await api.createRole(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "roles"] });
    },
    ...config,
  });
}

/**
 * Accepts either the bare payload (existing callers) or `{ data, draftId, idempotencyKey }`.
 *
 * The key is not optional in spirit: this client retries failed requests automatically
 * (enableRetry, 3 attempts), so a POST that times out after the server committed would otherwise
 * create a second farmer. Sending the key makes the retry return the first one instead.
 */
export function useCreateUserMutation() {
  const queryClient = useQueryClient();
  return useMutation<any, Error, any>({
    mutationFn: async (input: any) => {
      const api = getDashboardApiService();
      const isEnvelope = input && typeof input === "object" && "data" in input;
      const data = isEnvelope ? input.data : input;
      const draftId = isEnvelope ? input.draftId : undefined;
      const idempotencyKey = isEnvelope ? input.idempotencyKey : undefined;
      return await api.createUser(data, { draftId, idempotencyKey });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      // A submitted draft is gone server-side; drop it from the list without a refetch race.
      queryClient.invalidateQueries({ queryKey: ["registration-drafts"] });
    },
  });
}

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();
  return useMutation<any, Error, { id: string; data: any }>({
    mutationFn: async ({ id, data }) => {
      const api = getDashboardApiService();
      return await api.updateUser(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["rankedFarmers"] });
      queryClient.invalidateQueries({ queryKey: ["farmers"] });
    },
  });
}

export function useResetUserPasswordMutation() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, { id: string; newPassword: string }>({
    mutationFn: async ({ id, newPassword }) => {
      const api = getDashboardApiService();
      return await api.resetUserPassword(id, newPassword);
    },
    // The reset revokes the user's sessions server-side, so the session/online views are stale.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "sessions"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "online"] });
    },
  });
}

export function useResendInviteMutation() {
  return useMutation<void, Error, { id: string }>({
    mutationFn: async ({ id }) => {
      const api = getDashboardApiService();
      return await api.resendInvite(id);
    },
    // Nothing to invalidate: no cached view shows invite state. The outcome is the toast.
  });
}

export function useUpdateUserStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation<any, Error, { id: string; status: 'active' | 'disabled' }>({
    mutationFn: async ({ id, status }) => {
      const api = getDashboardApiService();
      return await api.updateUserStatus(id, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (id: string) => {
      const api = getDashboardApiService();
      await api.deleteUser(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
}

// --- Permissions Hooks ---

export function useModulesQuery(config?: QueryConfig<any[], Error>) {
  return useQuery({
    queryKey: ['dashboard', 'modules'],
    queryFn: () => {
      const api = getDashboardApiService();
      return api.getModules();
    },
    ...config,
  });
}

export function useCreateModuleMutation(
  config?: any
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { name: string; description?: string }) => {
      const api = getDashboardApiService();
      return api.createModule(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'modules'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'permissions'] });
    },
    ...config,
  });
}

export function usePermissionsQuery(config?: QueryConfig<any[], Error>) {
  return useQuery<any[], Error>({
    queryKey: ["admin", "permissions"],
    queryFn: async () => {
      const api = getDashboardApiService();
      return await api.getPermissions();
    },
    ...config,
  });
}

export function useCreatePermissionMutation() {
  const queryClient = useQueryClient();
  return useMutation<any, Error, { name: string; description: string }>({
    mutationFn: async ({ name, description }) => {
      const api = getDashboardApiService();
      return await api.createPermission(name, description);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "permissions"] });
    },
  });
}

export function useAssignPermissionMutation() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, { roleId: string; permissionId: string }>({
    mutationFn: async ({ roleId, permissionId }) => {
      const api = getDashboardApiService();
      await api.assignPermissionToRole(roleId, permissionId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "roles"] });
    },
  });
}

  export function useRevokePermissionMutation() {
    const queryClient = useQueryClient();
    return useMutation<void, Error, { roleId: string; permissionId: string }>({
      mutationFn: async ({ roleId, permissionId }) => {
        const api = getDashboardApiService();
        await api.revokePermissionFromRole(roleId, permissionId);
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["admin", "roles"] });
      },
    });
  }
  
  // --- Settings Hooks ---
  
  export function useSettings(config?: QueryConfig<any, Error>) {
    return useQuery<any, Error>({
      queryKey: ["dashboard", "settings"],
      queryFn: async () => {
        const api = getDashboardApiService();
        return await api.getSettings();
      },
      ...config,
    });
  }
  
  export function useUpdateSettings() {
    const queryClient = useQueryClient();
    return useMutation<any, Error, any>({
      mutationFn: async (data: any) => {
        const api = getDashboardApiService();
        return await api.updateSettings(data);
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["dashboard", "settings"] });
      },
    });
  }

  // --- Audit & Activity Hooks ---

  export function useAuditLogsQuery(
    params: { page?: number; limit?: number; userId?: string; actionType?: string; entityType?: string } = {},
    config?: QueryConfig<{ data: UserActivity[]; pagination: any }, Error>
  ) {
    return useQuery<{ data: UserActivity[]; pagination: any }, Error>({
      queryKey: ["admin", "audit-logs", params],
      queryFn: async () => {
        const api = getDashboardApiService();
        return await api.getAuditLogs(params);
      },
      placeholderData: (previousData: any) => previousData,
      ...config,
    });
  }

  export function useUserActivityQuery(userId?: string, limit = 20, config?: QueryConfig<UserActivity[], Error>) {
    return useQuery<UserActivity[], Error>({
      queryKey: ["admin", "user-activity", userId, limit],
      queryFn: async () => {
        if (!userId) return [];
        const api = getDashboardApiService();
        return await api.getUserActivity(userId, limit);
      },
      enabled: !!userId,
      ...config,
    });
  }

  // --- Reports & Analytics Hooks ---

  export function useReportSummaryQuery(config?: QueryConfig<any, Error>) {
    return useQuery<any, Error>({
      queryKey: ["admin", "reports", "summary"],
      queryFn: async () => {
        const api = getDashboardApiService();
        return await api.getReportSummary();
      },
      ...config,
    });
  }

  export function useInterventionsReportQuery(config?: QueryConfig<InterventionItem[], Error>) {
    return useQuery<any[], Error>({
      queryKey: ["admin", "reports", "interventions"],
      queryFn: async () => {
        const api = getDashboardApiService();
        return await api.getInterventionsReport();
      },
      ...config,
    });
  }

  export function useExtensionWorkersReportQuery(config?: QueryConfig<ExtensionWorkerReportItem[], Error>) {
    return useQuery<any[], Error>({
      queryKey: ["admin", "reports", "extension-workers"],
      queryFn: async () => {
        const api = getDashboardApiService();
        return await api.getExtensionWorkersReport();
      },
      ...config,
    });
  }

  export function useExportReportMutation() {
    return useMutation<any, Error, { type: 'pdf' | 'summary' | 'csv' }>({
      mutationFn: async ({ type }) => {
        const api = getDashboardApiService();
        return await api.exportReport(type);
      },
    });
  }

  export function useCreateInterventionMutation() {
    const queryClient = useQueryClient();
    return useMutation<any, Error, any>({
      mutationFn: async (data: any) => {
        const api = getDashboardApiService();
        return await api.createIntervention(data);
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["admin", "reports"] });
      },
    });
  }

  // --- ML Predictions & Cold-Start Hooks ---

  export function usePredictFarmerMutation() {
    return useMutation<any, Error, { farmerId: string; modelName?: string; modelAlias?: string }>({
      mutationFn: async ({ farmerId, modelName, modelAlias }) => {
        const api = getDashboardApiService();
        return await api.predictFarmer(farmerId, modelName, modelAlias);
      },
    });
  }

  export function usePredictColdstartMutation() {
    return useMutation<any, Error, { latitude: number; longitude: number; state?: string; cropType?: string; farmSize?: number }>({
      mutationFn: async (data) => {
        const api = getDashboardApiService();
        return await api.predictColdstartCoordinates(data);
      },
    });
  }

  // Crop-health scenario for the shared ML pipeline — returns { jobId }, progress over the socket.
  export function useRunCropHealthPredictionMutation() {
    return useMutation<any, Error, { latitude: number; longitude: number; crop: string; state?: string }>({
      mutationFn: async (params) => {
        const api = getDashboardApiService();
        return await api.runCropHealthPrediction(params);
      },
    });
  }


/**
 * Auth Query Hooks
 * Centralized queries and mutations for authentication
 * Follows the TanStack Query patterns for clean organization
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAuthApiService, getAuthRepository } from "@/lib/services";
import { AuthResponse, LoginType, RegisterUserType, User } from "@/types";
import { QueryConfig, MutationConfig } from "../types";
import { queryKeys } from "../query-keys";

// ============= QUERIES =============
export function useCurrentUser(config?: QueryConfig<User>) {
  return useQuery<User>({
    queryKey: queryKeys.auth.me(),
    queryFn: () => getAuthApiService().me(),
    enabled: config?.enabled ?? true,
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...config,
  });
}

export function useActiveSessions(config?: QueryConfig<any[]>) {
  return useQuery<any[]>({
    queryKey: ['auth', 'sessions'],
    queryFn: () => getAuthApiService().getSessions(),
    ...config,
  });
}

// ============= MUTATIONS =============

import { logoutUser } from "@/app/actions/auth";

export function useLoginMutation(
  config?: MutationConfig<any, Error, LoginType>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ email, password, remember }: LoginType) => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ email, password, remember }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Login failed");
      }

      return data;
    },
    onSuccess: async (data) => {
      getAuthRepository().setTokens(data.accessToken);
      await queryClient.fetchQuery({
        queryKey: queryKeys.auth.me(),
        queryFn: () => getAuthApiService().me(),
      });
    },
    ...config,
  });
}

export function useRegisterMutation(
  config?: MutationConfig<AuthResponse, Error, RegisterUserType>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      firstName,
      lastName,
      address,
      phone,
      roleId,
      email,
      password,
    }: RegisterUserType) => {
      const authApi = getAuthApiService();
      return authApi.register({
        firstName,
        lastName,
        address,
        phone,
        roleId,
        email,
        password,
      });
    },
    onSuccess:  (data) => {
      // getAuthRepository().setUser(data.user);
      // queryClient.setQueryData(queryKeys.auth.me(), data.user);
    },
    ...config,
  });
}

export function useLogoutMutation(config?: MutationConfig<void, Error, void>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await logoutUser();
      if (!response.success) {
        throw new Error("Logout failed");
      }
    },

    onSuccess: () => {
      getAuthRepository().clearTokens();
      queryClient.removeQueries({ queryKey: queryKeys.auth.all });
      queryClient.removeQueries({ queryKey: queryKeys.auth.me() });
      queryClient.clear();
    },

    ...config,
  });
}

export function useRevokeSessionMutation(config?: MutationConfig<any, Error, string>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const authApi = getAuthApiService();
      return authApi.revokeSession(sessionId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
    ...config,
  });
}

export function useRevokeAllOtherSessionsMutation(config?: MutationConfig<any, Error, void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const authApi = getAuthApiService();
      return authApi.revokeAllOtherSessions();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
    ...config,
  });
}

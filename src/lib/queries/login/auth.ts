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
        throw new Error(data.error || "Invalid email or password. Please check your credentials and try again.");
      }

      return data;
    },
    onSuccess: async (data) => {
      // Both tokens matter — the refresh token is what lets THIS tab silently refresh its own
      // access token later without ever touching another tab's session.
      getAuthRepository().setTokens(data.accessToken, data.refreshToken);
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
      userProfile,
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
        userProfile,
      });
    },
    onSuccess:  (data) => {
      // getAuthRepository().setUser(data.user);
      // queryClient.setQueryData(queryKeys.auth.me(), data.user);
    },
    ...config,
  });
}

/**
 * Registers an ORGANISATION. No token handling on success — the tenant is created PENDING, so there
 * is nothing to sign in with until it is approved.
 */
export function useTenantSignupMutation(
  config?: MutationConfig<any, Error, any>,
) {
  return useMutation({
    mutationFn: async (payload: any) => {
      const authApi = getAuthApiService();
      return authApi.tenantSignup(payload);
    },
    ...config,
  });
}

/**
 * Redeems an activation link. No token caching or session side effects on purpose — activating is
 * not signing in. The user lands on /login afterwards and authenticates with the password they just
 * chose, so the credential is exercised once before they depend on it.
 */
export function useActivateMutation(
  config?: MutationConfig<any, Error, { token: string; password: string }>,
) {
  return useMutation({
    mutationFn: async ({ token, password }: { token: string; password: string }) => {
      const authApi = getAuthApiService();
      return authApi.activate(token, password);
    },
    ...config,
  });
}

export function useLogoutMutation(config?: MutationConfig<void, Error, void>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      // Was calling the logoutUser() Server Action, which uses the stateless server-side auth
      // client (no Authorization header, no cookie) — the backend's /auth/logout couldn't
      // identify whose session to revoke and silently no-op'd. This tab's own refresh token
      // (sessionStorage) is what the backend actually needs to revoke the right session.
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: getAuthRepository().getRefreshToken() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error("Logout failed");
      }
    },

    onSuccess: () => {
      getAuthRepository().clearTokens();
      // Session-global realtime socket is now torn down here (on real logout) instead of on every
      // AuthGuard re-render — see AuthGuard's presence effect for why.
      import("@/lib/services").then(({ socketService }) => socketService.disconnect());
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

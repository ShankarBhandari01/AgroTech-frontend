/**
 * Auth Query Hooks
 * Centralized queries and mutations for authentication
 * Follows the TanStack Query patterns for clean organization
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAuthApiService, getAuthRepository } from "@/lib/services";
import { AuthResponse, LoginType, RegisterUserType } from "@/types";
import { QueryConfig, MutationConfig } from "../types";
import { queryKeys } from "../query-keys";

// ============= QUERIES =============

export function useCurrentUser(config?: QueryConfig) {
  const token = getAuthRepository().getToken();

  return useQuery({
    queryKey: queryKeys.auth.me(),

    queryFn: async () => {
      const authApi = getAuthApiService();
      return authApi.getCurrentUser();
    },

    enabled: !!token,

    retry: false,
    staleTime: 1000 * 60 * 10,

    ...config,
  });
}

// ============= MUTATIONS =============

export function useLoginMutation(
  config?: MutationConfig<AuthResponse, Error, LoginType>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ email, password }: LoginType) => {
      const authApi = getAuthApiService();
      return authApi.login(email, password);
    },
    onSuccess: (data) => {
      getAuthRepository().setTokens(
        data.tokens.accessToken,
        data.tokens.refreshToken,
      );
      getAuthRepository().setUser(data.user);
      queryClient.setQueryData(queryKeys.auth.me(), data.user);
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
    onSuccess: (data) => {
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
      const authApi = getAuthApiService();
      await authApi.logout();
    },

    onSuccess: () => {
      getAuthRepository().clearTokens();
      queryClient.removeQueries({ queryKey: queryKeys.auth.all });
      queryClient.removeQueries({ queryKey: queryKeys.auth.me() });
    },

    ...config,
  });
}

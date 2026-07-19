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
    staleTime: Infinity,
    ...config,
  });
}

// ============= MUTATIONS =============

export function useLoginMutation(
  config?: MutationConfig<AuthResponse, Error, LoginType>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ email, password, remember }: LoginType) => {
      const authApi = getAuthApiService();
      return authApi.login(email, password, remember);
    },
    onSuccess: async (data, variables) => {
      getAuthRepository().setTokens(
        data.tokens.accessToken, 
        data.tokens.refreshToken,
        variables.remember
      );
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
      const authApi = getAuthApiService();
      await authApi.logout();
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

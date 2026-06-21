/**
 * Auth Query Hooks
 * Centralized queries and mutations for authentication
 * Follows the TanStack Query patterns for clean organization
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAuthApiService } from "@/lib/services";
import { useAuthStore } from "@/lib/auth/auth.store";
import { AuthResponse, RegisterUserType } from "@/types";
import { QueryConfig, MutationConfig } from "./types";

// Query Keys Factory
export const authQueryKeys = {
  all: ["auth"] as const,
  me: () => [...authQueryKeys.all, "me"] as const,
};

// ============= QUERIES =============

export function useCurrentUser(config?: QueryConfig) {
  return useQuery({
    queryKey: authQueryKeys.me(),
    queryFn: async () => {
      const authApi = getAuthApiService();
      return authApi.getCurrentUser();
    },
    retry: false,
    ...config,
  });
}

// ============= MUTATIONS =============

interface LoginVariables {
  email: string;
  password: string;
}

export function useLoginMutation(
  config?: MutationConfig<AuthResponse, Error, LoginVariables>,
) {
  const setUser = useAuthStore((s) => s.setUser);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ email, password }: LoginVariables) => {
      const authApi = getAuthApiService();
      return authApi.login(email, password);
    },
    onSuccess: (data) => {
      setUser(data.user);
      queryClient.setQueryData(authQueryKeys.me(), data.user);
    },
    ...config,
  });
}

export function useRegisterMutation(
  config?: MutationConfig<AuthResponse, Error, RegisterUserType>,
) {
  const setUser = useAuthStore((s) => s.setUser);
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
      setUser(data.user);
      queryClient.setQueryData(authQueryKeys.me(), data.user);
    },
    ...config,
  });
}

export function useLogoutMutation(config?: MutationConfig<void, Error, void>) {
  const setUser = useAuthStore((s) => s.setUser);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const authApi = getAuthApiService();
      await authApi.logout();
    },
    onSuccess: () => {
      setUser(null);
      queryClient.setQueryData(authQueryKeys.me(), null);
      queryClient.invalidateQueries({ queryKey: authQueryKeys.all });
    },
    ...config,
  });
}

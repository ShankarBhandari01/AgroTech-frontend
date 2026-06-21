/**
 * useAuth Hook
 * Composite hook combining auth queries and mutations
 * Provides a clean interface for auth operations
 */

import {
  useCurrentUser,
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
} from "@/lib/queries";

export function useAuth() {
  const { data: user, isLoading, error: meError, refetch } = useCurrentUser();
  const login = useLoginMutation();
  const register = useRegisterMutation();
  const logout = useLogoutMutation();

  return {
    user: user || null,
    isLoading,
    error: meError,
    login,
    register,
    logout,
    refetch,
  };
}

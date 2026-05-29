import { useMutation, useQuery } from "@tanstack/react-query";
import { getAuthApiService } from "@/lib/services";
import { useAuthStore } from "@/lib/auth/auth.store";

export function useAuth() {
  const setUser = useAuthStore((s) => s.setUser);
  const authApi = getAuthApiService();

  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => authApi.getCurrentUser(),
    retry: false,
  });

  const login = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authApi.login(email, password),
    onSuccess: (data) => {
      setUser(data.user);
    },
  });

  const register = useMutation({
    mutationFn: ({ fullName, email, password }: any) =>
      authApi.register(fullName, email, password),
    onSuccess: (data) => {
      setUser(data.user);
    },
  });

  const logout = async () => {
    await authApi.logout();
    setUser(null);
  };

  return {
    user: me.data || null,
    isLoading: me.isLoading,
    login,
    register,
    logout,
  };
}

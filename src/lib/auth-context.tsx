'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { RegisterUserType, User } from '@/types';
import { getAuthRepository, getAuthApiService } from './services';
import { ErrorHandler, ApiError } from './core/error-handler';

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: ApiError | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterUserType) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const dummyContext: AuthContextType = {
  user: null,
  token: null,
  isLoading: true,
  error: null,
  login: async () => { },
  register: async () => { },
  logout: async () => { },
  clearError: () => { },
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  // Hydrate auth state from repository on mount
  useEffect(() => {
    const authRepo = getAuthRepository();
    const { token: storedToken, user: storedUser } = authRepo.hydrate();
    setToken(storedToken);
    setUser(storedUser);
    setIsHydrated(true);
  }, []);

  // Listen for logout events (e.g., from API 401 interceptor)
  useEffect(() => {
    const handleLogout = () => {
      setToken(null);
      setUser(null);
      setError(null);
    };

    window.addEventListener('auth:logout', handleLogout);
    return () => window.removeEventListener('auth:logout', handleLogout);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const authApi = getAuthApiService();
      const authRepo = getAuthRepository();

      const response = await authApi.login(email, password);

      console.log('Login response:', response);

      // Save tokens and user to repository and local state
      authRepo.setToken(response.tokens.accessToken);
      authRepo.setRefreshToken(response.tokens.refreshToken);
      authRepo.setUser(response.user);

      setToken(response.tokens.accessToken);
      setRefreshToken(response.tokens.refreshToken);
      setUser(response.user);

    } catch (err: any) {
      const apiError = err instanceof ApiError ? err : ErrorHandler.handle(err);
      setError(apiError);
      throw apiError;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (register: RegisterUserType) => {
    setIsLoading(true);
    setError(null);
    try {
      const authApi = getAuthApiService();
      const authRepo = getAuthRepository();
      const response = await authApi.register(register);
    } catch (err: any) {

      console.log('Registration error:', err);

      const apiError = err instanceof ApiError ? err : ErrorHandler.handle(err);
      setError(apiError);
      throw apiError;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      const authApi = getAuthApiService();
      const authRepo = getAuthRepository();
      await authApi.logout();
      authRepo.logout();
      setToken(null);
      setUser(null);
      setError(null);
    } catch (err) {
      console.error('Logout error:', err);
      // Still clear local state even if API call fails
      const authRepo = getAuthRepository();
      authRepo.logout();
      setToken(null);
      setUser(null);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  if (!isHydrated) {
    return (
      <AuthContext.Provider value={dummyContext}>
        {children}
      </AuthContext.Provider>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        error,
        login,
        register,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    if (typeof window !== 'undefined') {
      throw new Error('useAuth must be used within an AuthProvider');
    }
    return dummyContext;
  }
  return context;
}

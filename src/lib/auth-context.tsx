'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { User } from '@/types';
import { authService } from './auth-service';
import { apiClient } from './api-client';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  // Hydrate auth state from localStorage on mount
  useEffect(() => {
    const { token: storedToken, user: storedUser } = authService.hydrateAuth();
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

  const login = useCallback(
    async (email: string, password: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await apiClient.login(email, password);
        authService.setToken(response.token);
        authService.setUser(response.user);
        setToken(response.token);
        setUser(response.user);
      } catch (err: any) {
        const message = err?.message || 'Login failed';
        setError(message);
        throw new Error(message);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await apiClient.register(fullName, email, password);
        authService.setToken(response.token);
        authService.setUser(response.user);
        setToken(response.token);
        setUser(response.user);
      } catch (err: any) {
        const message = err?.message || 'Registration failed';
        setError(message);
        throw new Error(message);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const logout = useCallback(() => {
    authService.logout();
    setToken(null);
    setUser(null);
    setError(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Don't render children until hydration is complete (SSR safety)
  if (!isHydrated) {
    return <>{children}</>;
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

/**
 * Hook to access auth context
 * Must be used within AuthProvider
 * Returns null if context not available (for SSR)
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    // Throw only in client context, silent in SSR
    if (typeof window !== 'undefined') {
      throw new Error('useAuth must be used within an AuthProvider');
    }
    // During SSR, return a dummy context to prevent errors
    return {
      user: null,
      token: null,
      isLoading: false,
      error: null,
      login: async () => {},
      register: async () => {},
      logout: () => {},
      clearError: () => {},
    } as AuthContextType;
  }
  return context;
}

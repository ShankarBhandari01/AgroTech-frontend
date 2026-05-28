import { User } from '@/types';

const TOKEN_KEY = 'authToken';
const USER_KEY = 'authUser';

/**
 * Service for managing auth state in localStorage
 * Handles token and user persistence
 */
export const authService = {
  // ===== Token Management =====
  setToken(token: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(TOKEN_KEY, token);
    }
  },

  getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(TOKEN_KEY);
    }
    return null;
  },

  clearToken() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
    }
  },

  // ===== User Management =====
  setUser(user: User) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  },

  getUser(): User | null {
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem(USER_KEY);
      try {
        return user ? JSON.parse(user) : null;
      } catch {
        return null;
      }
    }
    return null;
  },

  clearUser() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(USER_KEY);
    }
  },

  // ===== Auth State =====
  isAuthenticated(): boolean {
    return this.getToken() !== null;
  },

  logout() {
    this.clearToken();
    this.clearUser();
  },

  // ===== Hydration =====
  hydrateAuth() {
    return {
      token: this.getToken(),
      user: this.getUser(),
    };
  },
};

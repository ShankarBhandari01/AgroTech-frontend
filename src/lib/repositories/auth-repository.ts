/**
 * Auth Repository
 * Implements Repository Pattern - data persistence abstraction
 * Single Responsibility - auth state management
 *
 * Tokens persist to sessionStorage, not localStorage/cookies — sessionStorage is genuinely
 * scoped per browser tab (a new tab, even same origin, starts with an empty sessionStorage), so
 * two tabs can hold two different logged-in users at once. localStorage and cookies are both
 * shared across every tab of the same origin, which is exactly the opposite of what's needed
 * here. The in-memory variables below are just a synchronous fast-path cache in front of
 * sessionStorage — each browser tab loads its own separate copy of this module (JS modules are
 * not shared across tabs), so the cache itself doesn't leak between tabs either.
 */

import { User } from "@/types";

const ACCESS_TOKEN_KEY = "agri_access_token";
const REFRESH_TOKEN_KEY = "agri_refresh_token";

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;
let memoryUser: User | null = null;

function isClient(): boolean {
  return typeof window !== "undefined";
}

export class AuthRepository {
  setTokens(accessToken: string, refreshToken?: string) {
    memoryAccessToken = accessToken;
    if (isClient()) sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);

    if (refreshToken) {
      memoryRefreshToken = refreshToken;
      if (isClient()) sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  }

  setUser(user: User) {
    memoryUser = user;
  }

  getUser(): User | null {
    return memoryUser;
  }

  getToken(): string | null {
    if (memoryAccessToken) return memoryAccessToken;
    if (isClient()) {
      memoryAccessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY);
    }
    return memoryAccessToken;
  }

  getRefreshToken(): string | null {
    if (memoryRefreshToken) return memoryRefreshToken;
    if (isClient()) {
      memoryRefreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY);
    }
    return memoryRefreshToken;
  }

  getTenantId(): string | null {
    return process.env.NEXT_PUBLIC_TENANT!;
  }

  clearTokens(): void {
    memoryAccessToken = null;
    memoryRefreshToken = null;
    memoryUser = null;
    if (isClient()) {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
      sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    this.clearTokens();
  }
}

/**
 * Auth Repository
 * Implements Repository Pattern - data persistence abstraction
 * Single Responsibility - auth state management
 */

import { User } from "@/types";
import { StorageRepository } from "../core/storage-repository";

const AUTH_TOKEN_KEY = "authToken";
const AUTH_REFRESH_TOKEN_KEY = "refreshToken";

export class AuthRepository {
  constructor(private storage: StorageRepository) {}

  setTokens(accessToken: string, refreshToken?: string) {
    this.storage.set(AUTH_TOKEN_KEY, accessToken);

    if (refreshToken) {
      this.storage.set(AUTH_REFRESH_TOKEN_KEY, refreshToken);
    }
  }

  getToken(): string | null {
    return this.storage.get<string>(AUTH_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return this.storage.get<string>(AUTH_REFRESH_TOKEN_KEY);
  }

  clearTokens(): void {
    this.storage.remove(AUTH_TOKEN_KEY);
    this.storage.remove(AUTH_REFRESH_TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    this.clearTokens();
  }

  hydrate(): { token: string | null; user: User | null } {
    return {
      token: this.getToken(),
      user: null,
    };
  }
}

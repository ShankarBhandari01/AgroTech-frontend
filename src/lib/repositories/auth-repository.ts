/**
 * Auth Repository
 * Implements Repository Pattern - data persistence abstraction
 * Single Responsibility - auth state management
 */

import { User } from "@/types";
import { STORAGE_KEYS } from "../storage/storage-keys";
import { StorageRepository } from "../storage/storage-repository";

const { AUTH_TOKEN_KEY, AUTH_REFRESH_TOKEN_KEY, USER } = STORAGE_KEYS;

export class AuthRepository {
  constructor(private storage: StorageRepository) {}

  setTokens(accessToken: string, refreshToken?: string, remember: boolean = true) {
    const storageType = remember ? "local" : "session";
    this.storage.set(AUTH_TOKEN_KEY, accessToken, storageType);

    if (refreshToken) {
      this.storage.set(AUTH_REFRESH_TOKEN_KEY, refreshToken, storageType);
    }
  }

  setUser(user: User) {
    this.storage.set(USER, user);
  }

  getUser(): User | null {
    return this.storage.get<User>(USER);
  }

  getToken(): string | null {
    return this.storage.get<string>(AUTH_TOKEN_KEY);
  }
  getTenantId(): string | null {
    return process.env.NEXT_PUBLIC_TENANT!;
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
}

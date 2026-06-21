/**
 * Auth Repository
 * Implements Repository Pattern - data persistence abstraction
 * Single Responsibility - auth state management
 */

import { User } from "@/types";
import { StorageRepository } from "../core/storage-repository";

const AUTH_TOKEN_KEY = "authToken";
const AUTH_USER_KEY = "authUser";

export class AuthRepository {
  constructor(private storage: StorageRepository) {
    this.storage.init([AUTH_TOKEN_KEY, AUTH_USER_KEY]);
  }

  setToken(token: string): void {
    this.storage.set(AUTH_TOKEN_KEY, token);
  }
  setRefreshToken(refreshToken: string): void {
    this.storage.set("refreshToken", refreshToken);
  }

  getToken(): string | null {
    return this.storage.get<string>(AUTH_TOKEN_KEY);
  }
  getRefreshToken(): string | null {
    return this.storage.get<string>("refreshToken");
  }

  clearToken(): void {
    this.storage.remove(AUTH_TOKEN_KEY);
  }

  setUser(user: User): void {
    this.storage.set(AUTH_USER_KEY, user);
  }

  getUser(): User | null {
    return this.storage.get<User>(AUTH_USER_KEY);
  }

  clearUser(): void {
    this.storage.remove(AUTH_USER_KEY);
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  logout(): void {
    this.clearToken();
    this.clearUser();
  }

  hydrate(): { token: string | null; user: User | null } {
    return {
      token: this.getToken(),
      user: this.getUser(),
    };
  }

  clear(): void {
    this.storage.clear();
  }
}

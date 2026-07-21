/**
 * Auth Repository
 * Implements Repository Pattern - data persistence abstraction
 * Single Responsibility - auth state management
 */

import { User } from "@/types";

let memoryAccessToken: string | null = null;
let memoryUser: User | null = null;

export class AuthRepository {
  setTokens(accessToken: string) {
    memoryAccessToken = accessToken;
  }

  setUser(user: User) {
    memoryUser = user;
  }

  getUser(): User | null {
    return memoryUser;
  }

  getToken(): string | null {
    return memoryAccessToken;
  }

  getTenantId(): string | null {
    return process.env.NEXT_PUBLIC_TENANT!;
  }

  clearTokens(): void {
    memoryAccessToken = null;
    memoryUser = null;
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    this.clearTokens();
  }
}

/**
 * Auth API Service
 * Implements Interface Segregation Principle - domain-specific API
 * Single Responsibility - auth API operations
 */

import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import { ApiResponse, AuthResponse, RegisterUserType } from "@/types";

// The backend has no dedicated "buyer" role yet — falls back to FARMER until one exists.
// Flagged for the backend to decide: add a BUYER role, or repurpose an existing one.
const ROLE_ID_TO_BACKEND_ROLES: Record<string, string[]> = {
  farmer: ["FARMER"],
  admin: ["ADMIN"],
  buyer: ["FARMER"],
};

export class AuthApiService {
  constructor(private httpClient: HttpClient) {}

  async login(email: string, password: string, remember?: boolean, returnFullResponse = false): Promise<any> {
    try {
      // response.data is the raw backend envelope {success, message, data: AuthResponse} — callers
      // that need the tokens read response.data.data, not response.data directly.
      const response = await this.httpClient.post<ApiResponse<AuthResponse>>("/auth/login", {
        email,
        password,
        remember,
      });
      return returnFullResponse ? response : response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async register(register: RegisterUserType): Promise<any> {
    try {
      const { roleId, userProfile, ...rest } = register;
      const payload = {
        ...rest,
        roles: ROLE_ID_TO_BACKEND_ROLES[roleId] ?? ["FARMER"],
        userProfile,
      };
      // Real route is /auth/register (RegisterUserRequest<T>) — /auth/register-tenant-user
      // doesn't exist on the Kotlin backend. Response data is the created user, not tokens.
      const response = await this.httpClient.post<ApiResponse<any>>(
        "/auth/register",
        payload,
      );
      return response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async me(): Promise<any> {
    try {
      const response = await this.httpClient.get("/auth/me");
      return response.data.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async refresh(refreshToken?: string, returnFullResponse = false): Promise<any> {
    try {
      // Pass the refreshToken in the body if provided, otherwise empty object
      const body = refreshToken ? { refreshToken } : {};
      // Same envelope shape as login: response.data is {success, message, data: AuthResponse}.
      const response = await this.httpClient.post<ApiResponse<AuthResponse>>("/auth/refresh", body);
      return returnFullResponse ? response : response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async logout(options?: { keepalive?: boolean }): Promise<any> {
    try {
      const response = await this.httpClient.post("/auth/logout", {}, options);
      return response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  // /auth/sessions (a multi-device session list) never existed on the backend. The real
  // self-service routes are GET/DELETE /sessions/{userId} — one session slot per user, not a
  // list of concurrent devices (no sessionId/userAgent/ipAddress/isCurrent fields exist on the
  // backend's session model at all). The Settings page's "Active Sessions" panel was built
  // against a richer multi-device model the backend doesn't implement; rather than fabricate
  // data, this returns an empty list so that UI safely shows its "no active sessions" state.
  // Flagged for the backend/product to decide: either add real multi-device session tracking, or
  // simplify that panel to a single "sign out everywhere" action against the one real session.
  async getSessions(): Promise<any[]> {
    return [];
  }

  async revokeSession(userId: string): Promise<any> {
    try {
      const response = await this.httpClient.delete(`/sessions/${userId}`);
      return response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  // No bulk "revoke all other sessions" endpoint exists — getSessions() above always returns an
  // empty list, so the UI button that triggers this never actually renders (it's gated on
  // `activeSessions.length > 1`). Kept as a named method (rather than deleted) so callers/hooks
  // don't need to change; throws clearly if it's ever somehow invoked instead of silently no-op'ing.
  async revokeAllOtherSessions(): Promise<any> {
    throw new Error("Not supported: the backend has no bulk session-revocation endpoint yet.");
  }
}

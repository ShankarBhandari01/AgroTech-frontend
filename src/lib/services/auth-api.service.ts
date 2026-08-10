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

  /**
   * Public organisation sign-up. Creates the tenant AND its first owner; the tenant lands PENDING
   * and cannot sign in until a platform owner approves it, so this returns no tokens.
   */
  async tenantSignup(payload: {
    organisationName: string;
    type: string;
    organisationEmail?: string;
    location?: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<any> {
    try {
      const response = await this.httpClient.post<ApiResponse<any>>("/auth/tenant-signup", payload);
      return response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  /**
   * Redeems an activation or password-reset link. Public — no session exists yet, which is the
   * whole point: the token is the credential.
   */
  async activate(token: string, password: string): Promise<any> {
    try {
      const response = await this.httpClient.post<ApiResponse<any>>("/auth/activate", {
        token,
        password,
      });
      return response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async me(): Promise<any> {
    try {
      const response = await this.httpClient.get("/auth/me");
      const data = response.data.data;
      if (data && data.userId && !data.id) {
        data.id = data.userId;
      }
      return data;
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

  // Real multi-device self-service session routes on the backend (AuthApi):
  //   GET    /auth/sessions       -> List<DeviceSessionInfo> {sessionId,userId,userAgent,ipAddress,lastActiveAt,isCurrent}
  //   DELETE /auth/sessions/{id}  -> revoke one device session (by sessionId)
  //   DELETE /auth/sessions       -> revoke all other device sessions
  // These back the Settings "Active Sessions" panel, which renders exactly those fields.
  async getSessions(): Promise<any[]> {
    try {
      const response = await this.httpClient.get<any>(`/auth/sessions`);
      return response.data?.data ?? [];
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async revokeSession(sessionId: string): Promise<any> {
    try {
      const response = await this.httpClient.delete(`/auth/sessions/${sessionId}`);
      return response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async revokeAllOtherSessions(): Promise<any> {
    try {
      const response = await this.httpClient.delete(`/auth/sessions`);
      return response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }
}

/**
 * Auth API Service
 * Implements Interface Segregation Principle - domain-specific API
 * Single Responsibility - auth API operations
 */

import { HttpClient } from "../core/http-client";
import { ErrorHandler } from "../core/error-handler";
import { AuthResponse, RegisterUserType } from "@/types";

export class AuthApiService {
  constructor(private httpClient: HttpClient) {}

  async login(email: string, password: string, remember?: boolean, returnFullResponse = false): Promise<any> {
    try {
      const response = await this.httpClient.post<AuthResponse>("/auth/login", {
        email,
        password,
        remember,
      });
      return returnFullResponse ? response : response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async register(register: RegisterUserType): Promise<AuthResponse> {
    try {
      const response = await this.httpClient.post<AuthResponse>(
        "/auth/register-tenant-user",
        register,
      );
      return response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async me(): Promise<any> {
    try {
      const response = await this.httpClient.get("/auth/me");
      return response.data.user;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async refresh(refreshToken?: string, returnFullResponse = false): Promise<any> {
    try {
      // Pass the refreshToken in the body if provided, otherwise empty object
      const body = refreshToken ? { refreshToken } : {};
      const response = await this.httpClient.post<AuthResponse>("/auth/refresh", body);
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

  async getSessions(): Promise<any[]> {
    try {
      const response = await this.httpClient.get("/auth/sessions");
      return response.data?.data || [];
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
      const response = await this.httpClient.delete("/auth/sessions");
      return response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }
}

/**
 * Auth API Service
 * Implements Interface Segregation Principle - domain-specific API
 * Single Responsibility - auth API operations
 */

import { HttpClient } from "../core/http-client";
import { ErrorHandler, ApiError } from "../core/error-handler";
import { AuthResponse, RegisterUserType } from "@/types";

export class AuthApiService {
  constructor(private httpClient: HttpClient) {}

  async login(email: string, password: string): Promise<AuthResponse> {
    try {
      const response = await this.httpClient.post<AuthResponse>("/auth/login", {
        email,
        password,
      });
      return response.data;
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

  async getCurrentUser(): Promise<any> {
    try {
      const response = await this.httpClient.get("/auth/me");
      return response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async logout(): Promise<void> {
    try {
      await this.httpClient.post("/auth/logout");
    } catch (error) {
      // Don't throw on logout - it should always succeed on client side
      console.warn("Logout error:", error);
    }
  }
}

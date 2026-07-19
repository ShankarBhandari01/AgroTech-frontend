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

  async login(email: string, password: string, remember?: boolean): Promise<AuthResponse> {
    try {
      const response = await this.httpClient.post<AuthResponse>("/auth/login", {
        email,
        password,
        remember,
      });
      return response.data;
    } catch (error) {
      console.log(JSON.stringify(error));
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

  async refresh(refreshToken: string): Promise<AuthResponse> {
    try {
      const response = await this.httpClient.post<AuthResponse>("/auth/refresh", {
        refreshToken,
      });
      return response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }

  async logout(): Promise<any> {
    try {
      const response = await this.httpClient.post("/auth/logout",{});
      return response.data;
    } catch (error) {
      throw ErrorHandler.handle(error);
    }
  }
}

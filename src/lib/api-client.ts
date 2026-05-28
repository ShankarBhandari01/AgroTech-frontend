import axios, { AxiosError, AxiosInstance } from 'axios';
import { AuthResponse } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

const axiosInstance: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - attach token to Authorization header
axiosInstance.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors and 401 (token expired)
axiosInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Token expired or invalid - clear auth and dispatch logout event
      if (typeof window !== 'undefined') {
        localStorage.removeItem('authToken');
        localStorage.removeItem('authUser');
        window.dispatchEvent(new Event('auth:logout'));
      }
    }
    return Promise.reject(error);
  }
);

/**
 * API client for auth endpoints
 * Communicates with backend at http://localhost:8080/api/v1
 */
export const apiClient = {
  /**
   * Login user with email and password
   * @param email User email
   * @param password User password
   * @returns Promise with user and token
   */
  async login(email: string, password: string): Promise<AuthResponse> {
    try {
      const response = await axiosInstance.post('/auth/login', {
        email,
        password,
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw {
          message: error.response?.data?.message || 'Login failed',
          code: error.response?.status,
        };
      }
      throw { message: 'An unexpected error occurred' };
    }
  },

  /**
   * Register new user
   * @param fullName User's full name
   * @param email User's email
   * @param password User's password
   * @returns Promise with user and token
   */
  async register(
    fullName: string,
    email: string,
    password: string
  ): Promise<AuthResponse> {
    try {
      const response = await axiosInstance.post('/auth/register', {
        fullName,
        email,
        password,
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw {
          message: error.response?.data?.message || 'Registration failed',
          code: error.response?.status,
        };
      }
      throw { message: 'An unexpected error occurred' };
    }
  },
};

export default axiosInstance;

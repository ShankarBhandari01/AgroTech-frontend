/**
 * Secure Storage Repository
 * Implements Single Responsibility - safe localStorage management
 * Provides memoization to reduce localStorage reads
 */

export interface StorageConfig {
  prefix?: string;
  useMemory?: boolean;
}

export class StorageRepository {
  private prefix: string;
  private useMemory: boolean;
  private memoryCache = new Map<string, any>();
  private initialized = false;

  constructor(config: StorageConfig = {}) {
    this.prefix = config.prefix ?? "app_";
    this.useMemory = config.useMemory ?? typeof window === "undefined";
  }

  private isClient(): boolean {
    return typeof window !== "undefined";
  }

  private getKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  set<T>(key: string, value: T): void {
    const fullKey = this.getKey(key);
    const serialized = JSON.stringify(value);

    this.memoryCache.set(fullKey, value);

    if (this.isClient() && !this.useMemory) {
      try {
        localStorage.setItem(fullKey, serialized);
      } catch (error) {
        console.warn(`Failed to set storage key ${key}:`, error);
      }
    }
  }

  get<T>(key: string, defaultValue?: T): T | null {
    const fullKey = this.getKey(key);

    // Check memory cache first
    if (this.memoryCache.has(fullKey)) {
      return this.memoryCache.get(fullKey);
    }

    if (!this.isClient() || this.useMemory) {
      return defaultValue ?? null;
    }

    try {
      const value = localStorage.getItem(fullKey);
      if (value === null) return defaultValue ?? null;

      const parsed = JSON.parse(value) as T;
      this.memoryCache.set(fullKey, parsed);
      return parsed;
    } catch (error) {
      console.warn(`Failed to parse storage key ${key}:`, error);
      return defaultValue ?? null;
    }
  }

  remove(key: string): void {
    const fullKey = this.getKey(key);
    this.memoryCache.delete(fullKey);

    if (this.isClient() && !this.useMemory) {
      try {
        localStorage.removeItem(fullKey);
      } catch (error) {
        console.warn(`Failed to remove storage key ${key}:`, error);
      }
    }
  }

  clear(): void {
    this.memoryCache.clear();

    if (this.isClient() && !this.useMemory) {
      try {
        Object.keys(localStorage).forEach((key) => {
          if (key.startsWith(this.prefix)) {
            localStorage.removeItem(key);
          }
        });
      } catch (error) {
        console.warn("Failed to clear storage:", error);
      }
    }
  }

  /**
   * Initialize from localStorage on client startup
   * Reduces subsequent read operations
   */
  init(keys: string[]): void {
    if (this.initialized || !this.isClient() || this.useMemory) return;

    keys.forEach((key) => {
      this.get(key); // Trigger memoization
    });

    this.initialized = true;
  }
}

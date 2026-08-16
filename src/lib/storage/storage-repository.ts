/**
 * Secure Storage Repository
 * safe localStorage management
 * Provides memoization to reduce localStorage reads
 */

export interface StorageConfig {
  prefix?: string;
  useMemory?: boolean;
}

export class StorageRepository {
  private readonly prefix: string;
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

  private syncSet(fullKey: string, value: any) {
    this.memoryCache.set(fullKey, value);
  }
  set<T>(key: string, value: T, storageType: "local" | "session" = "local"): void {
    const fullKey = this.getKey(key);
    try {
      const serialized = JSON.stringify(value);
      this.syncSet(fullKey, value);

      if (this.isClient() && !this.useMemory) {
        try {
          const storage = storageType === "session" ? sessionStorage : localStorage;
          storage.setItem(fullKey, serialized);
        } catch (error) {
          console.warn(`Failed to set storage key ${key}:`, error);
        }
      }
    } catch (error) {
      console.warn(`Storage serialization failed for ${key}`, error);
    }
  }

  get<T>(key: string, defaultValue?: T, storageType: "local" | "session" = "local"): T | null {
    const fullKey = this.getKey(key);

    if (this.memoryCache.has(fullKey)) {
      return this.memoryCache.get(fullKey);
    }

    if (!this.isClient() || this.useMemory) {
      return defaultValue ?? null;
    }

    try {
      // Reads only the storage it was asked for. It used to fall back to the *other* one, which
      // quietly defeats the entire point of choosing session vs local: a value written per-tab
      // could be read back from the browser-wide store, and vice versa.
      const storage = storageType === "session" ? sessionStorage : localStorage;
      const finalValue = storage.getItem(fullKey);

      if (finalValue === null) return defaultValue ?? null;

      const parsed = JSON.parse(finalValue) as T;

      // update cache
      this.memoryCache.set(fullKey, parsed);

      return parsed;
    } catch {
      return defaultValue ?? null;
    }
  }
  remove(key: string): void {
    const fullKey = this.getKey(key);
    this.memoryCache.delete(fullKey);

    if (this.isClient() && !this.useMemory) {
      try {
        localStorage.removeItem(fullKey);
        sessionStorage.removeItem(fullKey);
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
      const fullKey = this.getKey(key);
      const raw = localStorage.getItem(fullKey);

      if (raw) {
        try {
          this.memoryCache.set(fullKey, JSON.parse(raw));
        } catch {}
      }
    });

    this.initialized = true;
  }
}

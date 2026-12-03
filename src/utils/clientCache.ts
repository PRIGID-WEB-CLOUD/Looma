export interface CacheEntry<T> {
  value: T;
  storedAt: number;
  freshUntil: number;
  staleUntil: number;
}

export interface CacheGetOrFetchOptions {
  /** Duration in ms during which cached data is served without background refresh */
  ttlMs?: number;
  /** Additional duration in ms during which stale cached data is served while refreshing in background */
  staleWhileRevalidateMs?: number;
  /** Force bypassing fresh cache and re-fetching */
  forceRefresh?: boolean;
  /** Persist serializable cache entry in sessionStorage under this cache namespace */
  persist?: boolean;
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class ClientCache {
  private readonly namespace: string;
  private readonly maxEntries: number;
  private readonly memory = new Map<string, CacheEntry<unknown>>();
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private readonly storage: StorageAdapter | null;

  constructor(options?: {
    namespace?: string;
    maxEntries?: number;
    storage?: StorageAdapter | null;
  }) {
    this.namespace = options?.namespace || 'looma_cache_v1';
    this.maxEntries = Math.max(10, options?.maxEntries ?? 120);
    if (options?.storage !== undefined) {
      this.storage = options.storage;
    } else if (typeof window !== 'undefined' && window.sessionStorage) {
      this.storage = window.sessionStorage;
    } else {
      this.storage = null;
    }
  }

  private storageKey(key: string): string {
    return `${this.namespace}:${key}`;
  }

  private evictIfNeeded(): void {
    while (this.memory.size > this.maxEntries) {
      const oldestKey = this.memory.keys().next().value;
      if (oldestKey === undefined) break;
      this.memory.delete(oldestKey);
    }
  }

  private readEntry<T>(key: string, now: number, persist?: boolean): CacheEntry<T> | null {
    const mem = this.memory.get(key) as CacheEntry<T> | undefined;
    if (mem) {
      if (now <= mem.staleUntil) {
        // Refresh LRU position
        this.memory.delete(key);
        this.memory.set(key, mem);
        return mem;
      }
      this.memory.delete(key);
    }

    if (persist && this.storage) {
      try {
        const raw = this.storage.getItem(this.storageKey(key));
        if (!raw) return null;
        const parsed = JSON.parse(raw) as CacheEntry<T>;
        if (
          parsed &&
          typeof parsed.freshUntil === 'number' &&
          typeof parsed.staleUntil === 'number'
        ) {
          if (now <= parsed.staleUntil) {
            this.memory.set(key, parsed);
            this.evictIfNeeded();
            return parsed;
          }
          this.storage.removeItem(this.storageKey(key));
        }
      } catch {
        // ignore storage parse issues
      }
    }

    return null;
  }

  get<T>(
    key: string,
    options?: { allowStale?: boolean; persist?: boolean; now?: number }
  ): T | undefined {
    const now = options?.now ?? Date.now();
    const entry = this.readEntry<T>(key, now, options?.persist);
    if (!entry) return undefined;
    if (now <= entry.freshUntil) return entry.value;
    if (options?.allowStale && now <= entry.staleUntil) return entry.value;
    return undefined;
  }

  set<T>(
    key: string,
    value: T,
    options?: {
      ttlMs?: number;
      staleWhileRevalidateMs?: number;
      persist?: boolean;
      now?: number;
    }
  ): void {
    const now = options?.now ?? Date.now();
    const ttlMs = Math.max(0, options?.ttlMs ?? 60_000);
    const swrMs = Math.max(0, options?.staleWhileRevalidateMs ?? ttlMs * 3);
    const entry: CacheEntry<T> = {
      value,
      storedAt: now,
      freshUntil: now + ttlMs,
      staleUntil: now + ttlMs + swrMs,
    };
    this.memory.delete(key);
    this.memory.set(key, entry);
    this.evictIfNeeded();

    if (options?.persist && this.storage) {
      try {
        this.storage.setItem(this.storageKey(key), JSON.stringify(entry));
      } catch {
        // ignore quota limits
      }
    }
  }

  async getOrFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    options?: CacheGetOrFetchOptions & { now?: number }
  ): Promise<T> {
    const now = options?.now ?? Date.now();
    const ttlMs = options?.ttlMs ?? 60_000;
    const swrMs = options?.staleWhileRevalidateMs ?? ttlMs * 3;
    const persist = options?.persist ?? false;

    if (!options?.forceRefresh) {
      const existing = this.readEntry<T>(key, now, persist);
      if (existing) {
        if (now <= existing.freshUntil) {
          return existing.value;
        }
        // Stale-while-revalidate: serve immediately and refresh quietly in background
        if (now <= existing.staleUntil) {
          if (!this.inFlight.has(key)) {
            const bgPromise = fetcher()
              .then((fresh) => {
                this.set(key, fresh, {
                  ttlMs,
                  staleWhileRevalidateMs: swrMs,
                  persist,
                  now: options?.now,
                });
                return fresh;
              })
              .catch(() => existing.value)
              .finally(() => {
                this.inFlight.delete(key);
              });
            this.inFlight.set(key, bgPromise);
          }
          return existing.value;
        }
      }
    }

    const active = this.inFlight.get(key) as Promise<T> | undefined;
    if (active) return active;

    const promise = fetcher()
      .then((value) => {
        this.set(key, value, {
          ttlMs,
          staleWhileRevalidateMs: swrMs,
          persist,
          now: options?.now,
        });
        return value;
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  invalidate(key: string): void {
    this.memory.delete(key);
    if (this.storage) {
      try {
        this.storage.removeItem(this.storageKey(key));
      } catch {
        // ignore
      }
    }
  }

  invalidatePrefix(prefix: string): void {
    for (const key of Array.from(this.memory.keys())) {
      if (key.startsWith(prefix)) {
        this.memory.delete(key);
      }
    }
    if (this.storage && typeof window !== 'undefined' && this.storage === window.sessionStorage) {
      try {
        const fullPrefix = this.storageKey(prefix);
        const toRemove: string[] = [];
        for (let i = 0; i < window.sessionStorage.length; i += 1) {
          const k = window.sessionStorage.key(i);
          if (k && k.startsWith(fullPrefix)) {
            toRemove.push(k);
          }
        }
        for (const k of toRemove) {
          window.sessionStorage.removeItem(k);
        }
      } catch {
        // ignore
      }
    }
  }

  clear(): void {
    this.memory.clear();
    this.inFlight.clear();
  }

  size(): number {
    return this.memory.size;
  }
}

export const loomaClientCache = new ClientCache({
  namespace: 'looma_swr_v1',
  maxEntries: 150,
});

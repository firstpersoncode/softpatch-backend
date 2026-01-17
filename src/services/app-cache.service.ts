import { Injectable } from '@nestjs/common';

/**
 * App-level (singleton) cache for entities to handle concurrent requests.
 *
 * This solves the problem where frontend makes 4-6 parallel HTTP requests
 * on page load, each querying the same entities from database.
 *
 * Without app-level cache:
 * - REQUEST-scoped cache creates 1 instance per HTTP request
 * - Same entity queried 4-6 times (once per parallel request)
 *
 * With app-level cache:
 * - First request fetches from DB and caches (MISS)
 * - Next 5 parallel requests hit memory cache (HIT)
 * - Cache expires after TTL, ensuring fresh data
 *
 * Supports: tokens, recruiter entities, agencies, companies, and any other entities
 */
@Injectable()
export class AppCacheService {
  private readonly cache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_TTL_MS = 60 * 1000; // 60 seconds - balance between freshness and performance

  /**
   * Get an entity from cache or return undefined if not cached or expired
   */
  get<T = any>(key: string): T | undefined {
    const cached = this.cache.get(key);
    if (!cached) return undefined;

    const age = Date.now() - cached.timestamp;
    if (age > this.CACHE_TTL_MS) {
      this.cache.delete(key); // Clean up expired entry
      return undefined;
    }

    return cached.data as T;
  }

  /**
   * Store an entity in cache with current timestamp
   */
  set<T = any>(key: string, data: T): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    });
  }

  /**
   * Remove an entity from cache (e.g., on logout, data update)
   */
  delete(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Clear all cached entities (e.g., on app shutdown, security concern)
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics for monitoring
   */
  getStats() {
    const now = Date.now();
    let validCount = 0;
    let expiredCount = 0;

    for (const [, value] of this.cache) {
      const age = now - value.timestamp;
      if (age <= this.CACHE_TTL_MS) {
        validCount++;
      } else {
        expiredCount++;
      }
    }

    return {
      total: this.cache.size,
      valid: validCount,
      expired: expiredCount,
      ttlMs: this.CACHE_TTL_MS,
    };
  }

  /**
   * Clean up expired entries (call periodically or on-demand)
   */
  cleanup(): number {
    const now = Date.now();
    let removed = 0;

    for (const [key, value] of this.cache) {
      const age = now - value.timestamp;
      if (age > this.CACHE_TTL_MS) {
        this.cache.delete(key);
        removed++;
      }
    }

    return removed;
  }
}

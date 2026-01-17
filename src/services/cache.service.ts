import { Injectable, Scope } from '@nestjs/common';
import { AppCacheService } from './app-cache.service';
import { RequestCacheService } from './request-cache.service';

/**
 * Unified caching service that automatically handles two-tier caching (L1 + L2).
 *
 * This service provides a clean API for caching without exposing the complexity
 * of the two-tier caching strategy to consuming services.
 *
 * Architecture:
 * - L1 (App-level): Singleton cache with TTL (handles parallel requests)
 * - L2 (Request-level): Per-request cache (handles multiple calls in same request)
 *
 * Usage:
 * ```typescript
 * const user = await this.cacheService.getOrSet(
 *   'user:123',
 *   () => this.userRepository.findOne({ where: { id: 123 } }),
 *   { logContext: 'User' }
 * );
 * ```
 */
@Injectable({ scope: Scope.REQUEST })
export class CacheService {
  constructor(
    private readonly appCache: AppCacheService,
    private readonly requestCache: RequestCacheService,
  ) {}

  /**
   * Get a value from cache or execute factory function if not cached.
   * Automatically handles L1 (app-level) and L2 (request-level) caching.
   *
   * @param key - Unique cache key
   * @param factory - Async function to execute if cache miss
   * @param options - Optional configuration
   * @returns The cached or freshly fetched value
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    options?: {
      /** Context label for logging (e.g., 'User', 'Token', 'Recruiter Entity') */
      logContext?: string;
    },
  ): Promise<T> {
    // L1: Check app-level cache first (handles parallel requests)
    const l1Cached = this.appCache.get<T>(key);
    if (l1Cached) {
      //   if (options?.logContext) {
      //     console.log(`[L1 Cache HIT - ${options.logContext}] ${key}`);
      //   }
      return l1Cached;
    }

    // L2: Check request-level cache and execute factory if needed
    return this.requestCache.getOrSet(key, async () => {
      //   if (options?.logContext) {
      //     console.log(
      //       `[L1 Cache MISS - ${options.logContext}] ${key} - querying database`,
      //     );
      //   }

      const result = await factory();

      // Store in L1 cache for parallel requests and future requests
      if (result !== null && result !== undefined) {
        this.appCache.set(key, result);
      }

      return result;
    });
  }

  /**
   * Manually invalidate a cache entry (useful after updates/deletes).
   *
   * @param key - Cache key to invalidate
   */
  invalidate(key: string): void {
    this.appCache.delete(key);
    // Note: L2 cache is auto-cleared after request, no need to invalidate
  }

  /**
   * Clear all cached entries (use with caution).
   */
  clearAll(): void {
    this.appCache.clear();
  }
}

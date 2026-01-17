import { Injectable, Scope, Inject } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { Request } from 'express';

// Extend Express Request to include our cache
declare global {
  namespace Express {
    interface Request {
      _cache?: Map<string, any>;
      _pendingPromises?: Map<string, Promise<any>>;
    }
  }
}

/**
 * Request-scoped cache service for storing entities loaded during a single HTTP request.
 *
 * This service eliminates N+1 queries by caching entities (token, recruiter, agency, etc.)
 * that are loaded multiple times within the same request.
 *
 * Usage:
 * ```typescript
 * // In a service constructor
 * constructor(private readonly requestCache: RequestCacheService) {}
 *
 * // Cache a value
 * async getEntity(id: number) {
 *   return this.requestCache.getOrSet(
 *     `entity:${id}`,
 *     () => this.repository.findOne({ where: { id } })
 *   );
 * }
 * ```
 *
 * The cache is automatically cleared when the request ends (garbage collected).
 */
@Injectable({ scope: Scope.REQUEST })
export class RequestCacheService {
  private get cache(): Map<string, any> {
    if (!this.request._cache) {
      this.request._cache = new Map<string, any>();
    }
    return this.request._cache;
  }

  private get pendingPromises(): Map<string, Promise<any>> {
    if (!this.request._pendingPromises) {
      this.request._pendingPromises = new Map<string, Promise<any>>();
    }
    return this.request._pendingPromises;
  }

  constructor(@Inject(REQUEST) private readonly request: Request) {}

  /**
   * Get a cached value by key
   * @param key Cache key
   * @returns Cached value or undefined if not found
   */
  get<T>(key: string): T | undefined {
    return this.cache.get(key);
  }

  /**
   * Set a value in the cache
   * @param key Cache key
   * @param value Value to cache
   */
  set<T>(key: string, value: T): void {
    this.cache.set(key, value);
  }

  /**
   * Check if a key exists in the cache
   * @param key Cache key
   * @returns true if key exists
   */
  has(key: string): boolean {
    return this.cache.has(key);
  }

  /**
   * Delete a key from the cache
   * @param key Cache key
   * @returns true if key was deleted
   */
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  /**
   * Clear all cached values
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache size (number of entries)
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Get a cached value or compute and cache it if not found.
   * This is the primary method for eliminating duplicate queries.
   *
   * @param key Cache key
   * @param factory Async function that computes the value if not cached
   * @returns Cached or newly computed value
   *
   * @example
   * ```typescript
   * const recruiter = await this.requestContext.getOrSet(
   *   `recruiter:${userId}`,
   *   () => this.recruiterRepository.findOne({ where: { userId } })
   * );
   * ```
   */
  async getOrSet<T>(key: string, factory: () => Promise<T>): Promise<T> {
    // Check if already cached
    if (this.cache.has(key)) {
      return this.cache.get(key);
    }

    // Check if there's a pending promise for this key (race condition protection)
    if (this.pendingPromises.has(key)) {
      return this.pendingPromises.get(key);
    }

    // Create deferred promise SYNCHRONOUSLY before any async work
    let resolvePromise: (value: T) => void;
    let rejectPromise: (error: any) => void;

    const promise = new Promise<T>((resolve, reject) => {
      resolvePromise = resolve;
      rejectPromise = reject;
    });

    // Store promise IMMEDIATELY (synchronously) to prevent race conditions
    this.pendingPromises.set(key, promise);

    // Defer factory execution to next microtask to ensure promise is registered first
    // This prevents synchronous factory execution from racing with concurrent calls
    Promise.resolve()
      .then(() => factory())
      .then((value) => {
        this.cache.set(key, value);
        this.pendingPromises.delete(key);
        resolvePromise(value);
      })
      .catch((error) => {
        this.pendingPromises.delete(key);
        rejectPromise(error);
      });

    return promise;
  }

  /**
   * Get a cached value or compute and cache it synchronously if not found.
   * Use this for non-async factory functions.
   *
   * @param key Cache key
   * @param factory Sync function that computes the value if not cached
   * @returns Cached or newly computed value
   */
  getOrSetSync<T>(key: string, factory: () => T): T {
    if (this.cache.has(key)) {
      return this.cache.get(key);
    }

    const value = factory();
    this.cache.set(key, value);

    return value;
  }

  /**
   * Wrap a function to automatically cache its results based on arguments.
   * Useful for creating memoized versions of frequently called methods.
   *
   * @param prefix Cache key prefix
   * @param fn Function to wrap
   * @returns Memoized function
   *
   * @example
   * ```typescript
   * const cachedFind = this.requestContext.memoize(
   *   'user',
   *   (id: number) => this.userRepository.findOne({ where: { id } })
   * );
   *
   * // First call hits DB
   * await cachedFind(1);
   * // Second call returns cached result
   * await cachedFind(1);
   * ```
   */
  memoize<TArgs extends any[], TResult>(
    prefix: string,
    fn: (...args: TArgs) => Promise<TResult>,
  ): (...args: TArgs) => Promise<TResult> {
    return async (...args: TArgs) => {
      const key = `${prefix}:${JSON.stringify(args)}`;
      return this.getOrSet(key, () => fn(...args));
    };
  }
}

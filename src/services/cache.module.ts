import { Module } from '@nestjs/common';
import { RequestCacheService } from './request-cache.service';
import { AppCacheService } from './app-cache.service';
import { CacheService } from './cache.service';

/**
 * Module that provides caching services for the application.
 *
 * Exports:
 * - CacheService: Unified two-tier caching (recommended for most use cases)
 * - RequestCacheService: Request-scoped cache (L2 - advanced use only)
 * - AppCacheService: App-level cache (L1 - advanced use only)
 */
@Module({
  providers: [RequestCacheService, AppCacheService, CacheService],
  exports: [RequestCacheService, AppCacheService, CacheService],
})
export class CacheModule {}

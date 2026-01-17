import { Injectable } from '@nestjs/common';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';

/**
 * Service for managing frameworks with app-level caching
 * Frameworks are reference data that rarely change, so we cache them
 * at the application level (not per-request) with a 5-minute TTL
 */
@Injectable()
export class FrameworkService {
  private cachedFrameworks: FrameworkEntity[] | null = null;
  private cacheTimestamp: number = 0;
  private readonly CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

  constructor(private readonly frameworkRepository: FrameworkRepository) {}

  /**
   * Get all frameworks with app-level caching
   * Cache is shared across all requests and refreshed every 5 minutes
   */
  async getFrameworks(): Promise<FrameworkEntity[]> {
    const now = Date.now();
    const cacheAge = now - this.cacheTimestamp;

    // Return cached data if still valid
    if (this.cachedFrameworks && cacheAge < this.CACHE_TTL_MS) {
      return this.cachedFrameworks;
    }

    // Fetch fresh data from database
    const frameworks = await this.frameworkRepository.find({
      order: { name: 'ASC' },
    });

    // Update cache
    this.cachedFrameworks = frameworks;
    this.cacheTimestamp = now;

    return frameworks;
  }

  /**
   * Clear the cache manually (useful after adding/updating frameworks)
   */
  clearCache(): void {
    this.cachedFrameworks = null;
    this.cacheTimestamp = 0;
  }
}

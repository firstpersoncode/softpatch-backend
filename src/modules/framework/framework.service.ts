import { Injectable } from '@nestjs/common';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';
import { CacheService } from 'src/services/cache.service';

@Injectable()
export class FrameworkService {
  constructor(
    private readonly frameworkRepository: FrameworkRepository,
    private readonly cacheService: CacheService,
  ) {}

  async getFrameworks(): Promise<FrameworkEntity[]> {
    const cacheKey = 'frameworks:all';

    return this.cacheService.getOrSet<FrameworkEntity[]>(cacheKey, async () => {
      const frameworks = await this.frameworkRepository.find({
        order: { name: 'ASC' },
      });

      return frameworks;
    });
  }
}

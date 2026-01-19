import { Injectable, NotFoundException } from '@nestjs/common';
import {
  TalentEntity,
  TalentRepository,
} from 'src/entities/talent/talent.entity';
import { TokenEntity } from 'src/entities/token.entity';
import { CacheService } from 'src/services/cache.service';
import { talentEntityCacheKey } from 'src/utils/cacheKeys';

@Injectable()
export class TalentService {
  constructor(
    private readonly talentRepository: TalentRepository,
    private readonly cacheService: CacheService,
  ) {}

  private async getTalentEntity(session: TokenEntity): Promise<TalentEntity> {
    const user = session.user;
    const cacheKey = talentEntityCacheKey(user.id);

    return this.cacheService.getOrSet(cacheKey, async () => {
      const entity = await this.talentRepository.findOne({
        where: { user: { id: session.user.id } },
        relations: {
          profile: true,
          experiences: { frameworks: true },
          projects: { frameworks: true },
          skills: {
            frameworks: true,
            assessments: {
              assessment: true,
            },
          },
          resumes: true,
          job_preference: true,
        },
        order: {
          resumes: {
            created_at: 'DESC',
          },
        },
      });

      if (!entity) {
        throw new NotFoundException('Talent entity not found.');
      }

      return entity;
    });
  }

  async getEntity(session: TokenEntity): Promise<TalentEntity> {
    const entity = await this.getTalentEntity(session);

    const latestResume = entity.resumes?.[0];
    entity.resumes = latestResume ? [latestResume] : [];

    return entity;
  }
}

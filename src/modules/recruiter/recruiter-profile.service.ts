import { Injectable } from '@nestjs/common';
import { RecruiterService } from './recruiter.service';
import { RecruiterProfileRepository } from 'src/entities/recruiter/recruiter_profile.entity';
import { TokenEntity } from 'src/entities/token.entity';
import { recruiterEntityCacheKey } from 'src/utils/cacheKeys';
import { CacheService } from 'src/services/cache.service';

export class ProfileDto {
  name: string;
  title: string;
  contact_email: string;
}

@Injectable()
export class RecruiterProfileService {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly recruiterProfileRepository: RecruiterProfileRepository,
    private readonly cacheService: CacheService,
  ) {}

  async saveProfile(session: TokenEntity, profile: ProfileDto): Promise<void> {
    const recruiter = await this.recruiterService.getEntity(session);

    const currentProfile = recruiter.profile;
    const _profile = {
      name: profile.name,
      title: profile.title,
      contact_email: profile.contact_email,
    };

    if (!currentProfile) {
      await this.recruiterProfileRepository.save({
        ..._profile,
        recruiter,
      });
    } else {
      await this.recruiterProfileRepository.update(
        { id: currentProfile.id },
        _profile,
      );
    }

    const recruiterCacheKey = recruiterEntityCacheKey(session.user.id);
    this.cacheService.invalidate(recruiterCacheKey);
  }
}

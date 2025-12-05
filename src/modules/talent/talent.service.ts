import { Injectable, NotFoundException } from '@nestjs/common';
import { UserEntity } from 'src/entities/user.entity';
import {
  TalentEntity,
  TalentRepository,
} from 'src/entities/talent/talent.entity';

@Injectable()
export class TalentService {
  constructor(private readonly talentRepository: TalentRepository) {}

  async getEntity(user: UserEntity): Promise<TalentEntity> {
    const entity = await this.talentRepository.findOne({
      where: { user: { id: user.id } },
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

    const latestResume = entity.resumes?.[0];
    entity.resumes = latestResume ? [latestResume] : [];

    return entity;
  }
}

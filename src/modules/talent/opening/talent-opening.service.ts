import { Injectable, NotFoundException } from '@nestjs/common';
import {
  OpeningEntity,
  OpeningRepository,
} from 'src/entities/opening/opening.entity';
import { TokenEntity } from 'src/entities/token.entity';
import { IsNull } from 'typeorm';
import { TalentService } from '../talent.service';
import { OpeningCandidateRepository } from 'src/entities/opening/opening_candidate.entity';

export class OpeningFiltersDto {
  page?: number;
  limit?: number;
}

@Injectable()
export class TalentOpeningService {
  constructor(
    private readonly talentService: TalentService,
    private readonly openingRepository: OpeningRepository,
    private readonly openingCandidateRepository: OpeningCandidateRepository,
  ) {}

  async getOpenings(session: TokenEntity, filters: OpeningFiltersDto) {
    console.log('Filters:', filters);
    const page = Number(filters.page || 1);
    const limit = Number(filters.limit || 10);

    const talent = await this.talentService.getEntity(session.user);

    const candidates = await this.openingCandidateRepository.find({
      where: {
        talent: {
          id: talent.id,
        },
        pipeline: {
          finished_at: IsNull(),
        },
      },
      relations: {
        pipeline: {
          opening: {
            company: {
              profile: true,
            },
          },
        },
        notes: true,
        schedules: {
          assessment: {
            assessment: true,
          },
        },
      },
      order: {
        created_at: 'DESC',
        // notes: { created_at: 'DESC' },
        // schedules: { created_at: 'DESC' },
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    candidates.forEach((candidate) => {
      const logs = candidate.notes
        .filter((note) => note.type === 'log')
        .sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
      const latestLog = logs[0];
      candidate.notes = latestLog ? [latestLog] : [];
      const upcomingSchedules = candidate.schedules
        .filter((schedule) =>
          ['pending', 'confirmed'].includes(schedule.status),
        )
        .sort((a, b) => a.created_at.getTime() - b.created_at.getTime());
      const latestSchedule = upcomingSchedules[0];
      candidate.schedules = latestSchedule ? [latestSchedule] : [];
    });

    return candidates;
  }

  async countOpenings(session: TokenEntity) {
    const talent = await this.talentService.getEntity(session.user);

    const count = await this.openingCandidateRepository.count({
      where: {
        talent: {
          id: talent.id,
        },
        pipeline: {
          finished_at: IsNull(),
        },
      },
    });

    return count;
  }

  async getOpeningById(openingId: number): Promise<OpeningEntity> {
    const opening = await this.openingRepository.findOne({
      where: { id: openingId },
      relations: {
        frameworks: true,
        optional_frameworks: true,
        pipelines: true,
        company: {
          profile: true,
        },
      },
    });

    if (!opening) {
      throw new NotFoundException('Opening not found.');
    }

    const currentPipeline = opening.pipelines.find(
      (pipeline) => !pipeline.finished_at,
    );

    return { ...opening, pipelines: currentPipeline ? [currentPipeline] : [] };
  }
}

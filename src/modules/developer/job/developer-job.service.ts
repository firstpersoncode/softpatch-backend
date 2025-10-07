import { BadRequestException, Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import {
  ClientJobEntity,
  ClientJobRepository,
} from 'src/entities/client/client_job.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { ILike, In } from 'typeorm';
import { PipelineRepository } from 'src/entities/pipeline/pipeline.entity';
import { AgencyHiringService } from 'src/modules/agency/hiring/agency-hiring.service';

@Injectable()
export class DeveloperJobService {
  constructor(
    private readonly pipelineRepository: PipelineRepository,
    private readonly clientJobRepository: ClientJobRepository,
    private readonly agencyHiringService: AgencyHiringService,
  ) {}

  async fetchJobs(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    filters: {
      page: number;
      limit: number;
      frameworks?: string;
      search?: string;
      sortBy?: 'score' | 'updated_at';
    },
  ): Promise<ClientJobEntity[]> {
    // Get developer from session with all framework relations
    const developer = session.user.entity;

    const setting = developer.setting;

    const pipelines = await this.pipelineRepository.find({
      where: {
        finished: false,
        ...(setting && Object.keys(setting).length
          ? {
              jobs: {
                ...(setting.work_setups?.length
                  ? {
                      work_setup: In(setting.work_setups),
                    }
                  : {}),
                ...(setting.job_arrangements?.length
                  ? {
                      job_arrangement: In(setting.job_arrangements),
                    }
                  : {}),
                ...(setting.timezones?.length
                  ? {
                      timezone: In(setting.timezones),
                    }
                  : {}),
                ...(setting.locations?.length
                  ? {
                      location: In(setting.locations),
                    }
                  : {}),
              },
            }
          : {}),
      },
      relations: {
        jobs: true,
      },
    });

    if (!pipelines.length) {
      return [];
    }

    const jobs = pipelines.map((pipeline) => pipeline.jobs).flat();
    const jobIds = jobs.map((job) => job.id);

    let filterFrameworks = [];
    // console.log(filters.frameworks);
    if (filters.frameworks) {
      filterFrameworks = filters.frameworks
        .split(',')
        .map((id) => parseInt(id.trim()))
        .filter((id) => !isNaN(id));
    }

    const where: any = {
      id: In(jobIds),
      ...(filterFrameworks.length
        ? {
            frameworks: { id: In(filterFrameworks) },
          }
        : {}),
    };

    const wheres = [];

    if (filters.search) {
      wheres.push({
        ...where,
        title: ILike(`%${filters.search}%`),
      });

      wheres.push({
        ...where,
        client: {
          profile: {
            company_name: ILike(`%${filters.search}%`),
          },
        },
      });
    }

    const skip = (Number(filters.page) - 1) * Number(filters.limit);
    const take = Number(filters.limit);

    // Query all jobs directly from database
    const allJobs = (await this.clientJobRepository.find({
      where: wheres.length > 0 ? wheres : where,
      relations: {
        frameworks: true,
        optional_frameworks: true,
        client: {
          profile: true,
        },
      },
      skip,
      take,
    })) as (ClientJobEntity & { score: number })[];

    if (!allJobs.length) {
      return [];
    }

    for (const job of allJobs) {
      job.score = await this.agencyHiringService.calculateScore(developer, job);
    }

    // Filter and score jobs based on framework matching
    return (
      allJobs
        // .filter(({ score }) => score > 0) // Only return jobs with matching frameworks
        .sort((a, b) =>
          filters.sortBy === 'score'
            ? b.score - a.score
            : new Date(b.updated_at || b.created_at).getTime() -
              new Date(a.updated_at || a.created_at).getTime(),
        )
    );
  }

  async countJobs(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    filters: {
      frameworks?: string;
      search?: string;
    },
  ): Promise<number> {
    const developer = session.user.entity;
    const setting = developer.setting;

    const pipelines = await this.pipelineRepository.find({
      where: {
        finished: false,
        ...(setting && Object.keys(setting).length
          ? {
              jobs: {
                ...(setting.work_setups?.length
                  ? {
                      work_setup: In(setting.work_setups),
                    }
                  : {}),
                ...(setting.job_arrangements?.length
                  ? {
                      job_arrangement: In(setting.job_arrangements),
                    }
                  : {}),
                ...(setting.timezones?.length
                  ? {
                      timezone: In(setting.timezones),
                    }
                  : {}),
                ...(setting.locations?.length
                  ? {
                      location: In(setting.locations),
                    }
                  : {}),
              },
            }
          : {}),
      },
      relations: {
        jobs: true,
      },
    });

    const jobIds = pipelines
      .map((pipeline) => pipeline.jobs)
      .flat()
      .map((job) => job.id);

    let filterFrameworks = [];
    if (filters.frameworks) {
      filterFrameworks = filters.frameworks
        .split(',')
        .map((id) => parseInt(id.trim()))
        .filter((id) => !isNaN(id));
    }

    const where: any = {
      id: In(jobIds),
      ...(filterFrameworks.length
        ? {
            frameworks: { id: In(filterFrameworks) },
          }
        : {}),
    };

    const wheres = [];

    if (filters.search) {
      wheres.push({
        ...where,
        title: ILike(`%${filters.search}%`),
      });

      wheres.push({
        ...where,
        client: {
          profile: {
            company_name: ILike(`%${filters.search}%`),
          },
        },
      });
    }

    const allJobs = await this.clientJobRepository.find({
      where: wheres.length > 0 ? wheres : where,
      relations: {
        frameworks: true,
        optional_frameworks: true,
        client: {
          profile: true,
        },
      },
    });

    return allJobs.length;
  }

  async fetchJob(jobId: ClientJobEntity['id']): Promise<ClientJobEntity> {
    const job = await this.clientJobRepository.findOne({
      where: { id: jobId },
      relations: {
        client: {
          profile: true,
        },
        frameworks: true,
        optional_frameworks: true,
        files: true,
      },
    });

    if (!job) throw new BadRequestException('Job is required');

    return job;
  }

  async fetchJobPublic(jobId: ClientJobEntity['id']): Promise<ClientJobEntity> {
    const job = await this.clientJobRepository.findOne({
      where: { id: jobId },
      relations: {
        frameworks: true,
        optional_frameworks: true,
      },
      select: {
        id: true,
        job_arrangement: true,
        location: true,
        timezone: true,
        title: true,
        work_setup: true,
        years_of_experience: true,
        description: true,
      },
    });

    if (!job) throw new BadRequestException('Job is required');

    return job;
  }
}

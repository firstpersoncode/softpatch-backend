import { BadRequestException, Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import {
  ClientJobEntity,
  ClientJobRepository,
} from 'src/entities/client/client_job.entity';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import { ILike, In } from 'typeorm';
import {
  PipelineCandidateStatusEntity,
  PipelineCandidateStatusRepository,
} from 'src/entities/pipeline/pipeline_candidate-status.entity';
import { isBefore } from 'date-fns';
import { PipelineRepository } from 'src/entities/pipeline/pipeline.entity';
import { AgencyHiringService } from 'src/modules/agency/hiring/agency-hiring.service';
import {
  OrganizationTestEntity,
  OrganizationTestRepository,
} from 'src/entities/organization/organization_test.entity';
import {
  ScheduleSlotEntity,
  ScheduleSlotRepository,
} from 'src/entities/schedule/schedule_slot.entity';
import { AgencyRepository } from 'src/entities/agency/agency.entity';
import { ClientRepository } from 'src/entities/client/client.entity';

@Injectable()
export class DeveloperHiringService {
  constructor(
    private readonly pipelineRepository: PipelineRepository,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly clientJobRepository: ClientJobRepository,
    private readonly organizationTestRepository: OrganizationTestRepository,
    private readonly pipelineCandidateStatusRepository: PipelineCandidateStatusRepository,
    private readonly agencyHiringService: AgencyHiringService,
    private readonly scheduleSlotRepository: ScheduleSlotRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly clientRepository: ClientRepository,
  ) {}

  async fetchCandidates(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<PipelineCandidateEntity[]> {
    const candidates = await this.pipelineCandidateRepository.find({
      where: {
        developer: { id: session.user.entity.id },
        pipeline: { finished: false },
      },
      relations: {
        logs: {
          owner: true,
        },
        developer: {
          profile: true,
          user: true,
        },
        job: {
          client: {
            profile: true,
          },
          frameworks: true,
          optional_frameworks: true,
        },
      },
      order: {
        logs: {
          created_at: 'ASC',
        },
      },
    });

    if (!candidates.length) {
      return [];
    }

    // delete passwords
    candidates.forEach((candidate) => {
      delete candidate.developer.user.password;
    });

    const activeCandidates = candidates
      .filter((candidate) => {
        const lastLog = candidate.logs[candidate.logs.length - 1];
        return !['candidate', 'hired', 'rejected'].includes(lastLog.status);
      })
      .map((candidate) => {
        candidate.logs
          .filter((log) => !!log.owner)
          .forEach((log) => {
            delete log.owner.password;
          });

        const lastLog = candidate.logs[candidate.logs.length - 1];
        return {
          ...candidate,
          status: lastLog,
        };
      });

    return activeCandidates;
  }

  async fetchCandidate(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<PipelineCandidateEntity & { schedules: ScheduleSlotEntity[] }> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: {
        developer: { id: session.user.entity.id },
        id: candidateId,
      },
      relations: {
        logs: {
          owner: true,
        },
        developer: {
          profile: true,
          user: true,
        },
        job: {
          client: {
            profile: true,
          },
          frameworks: true,
          optional_frameworks: true,
        },
      },
      order: {
        logs: {
          created_at: 'ASC',
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate not found');

    candidate.logs
      .filter((log) => !!log.owner)
      .forEach((log) => {
        delete log.owner.password;
      });

    for (const log of candidate.logs) {
      if (log.feedback?.data?.agency_id) {
        const agency = await this.agencyRepository.findOne({
          where: { id: log.feedback.data.agency_id },
          relations: {
            profile: true,
          },
        });

        if (agency) {
          log.feedback.data.agency = agency;
        }
      }

      if (log.feedback?.data?.client_id) {
        const client = await this.clientRepository.findOne({
          where: { id: log.feedback.data.client_id },
          relations: {
            profile: true,
          },
        });

        if (client) {
          log.feedback.data.client = client;
        }
      }
    }

    const schedules = await this.scheduleSlotRepository.find({
      where: {
        developer: { id: candidate.developer.id },
      },
      relations: {
        schedule: {
          client: {
            profile: true,
          },
          agency: {
            organization: true,
            profile: true,
          },
        },
      },
    });

    return { ...candidate, schedules };
  }

  async fetchCandidateByJob(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    jobId: ClientJobEntity['id'],
  ): Promise<PipelineCandidateEntity & { schedules: ScheduleSlotEntity[] }> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: {
        developer: { id: session.user.entity.id },
        job: { id: jobId },
      },
      relations: {
        logs: {
          owner: true,
        },
        developer: {
          profile: true,
          user: true,
        },
        job: {
          client: {
            profile: true,
          },
          frameworks: true,
          optional_frameworks: true,
        },
      },
      order: {
        logs: {
          created_at: 'ASC',
        },
      },
    });

    if (!candidate) throw new BadRequestException('Candidate not found');

    candidate.logs
      .filter((log) => !!log.owner)
      .forEach((log) => {
        delete log.owner.password;
      });

    for (const log of candidate.logs) {
      if (log.feedback?.data?.agency_id) {
        const agency = await this.agencyRepository.findOne({
          where: { id: log.feedback.data.agency_id },
          relations: {
            profile: true,
          },
        });

        if (agency) {
          log.feedback.data.agency = agency;
        }
      }

      if (log.feedback?.data?.client_id) {
        const client = await this.clientRepository.findOne({
          where: { id: log.feedback.data.client_id },
          relations: {
            profile: true,
          },
        });

        if (client) {
          log.feedback.data.client = client;
        }
      }
    }

    const schedules = await this.scheduleSlotRepository.find({
      where: {
        developer: { id: candidate.developer.id },
      },
      relations: {
        schedule: {
          client: {
            profile: true,
          },
          agency: {
            organization: true,
            profile: true,
          },
        },
      },
    });

    return { ...candidate, schedules };
  }

  async fetchCandidateLog(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
    logId: PipelineCandidateStatusEntity['id'],
  ): Promise<PipelineCandidateStatusEntity> {
    const developer = session.user.entity;

    const log = await this.pipelineCandidateStatusRepository.findOne({
      where: {
        id: logId,
        candidate: { id: candidateId, developer: { id: developer.id } },
      },
      relations: {
        candidate: {
          job: true,
          developer: {
            profile: true,
            user: true,
          },
        },
      },
    });

    if (!log) throw new BadRequestException('Log is not found');

    delete log.candidate.developer.user.password;

    if (log.feedback?.type === 'test-schedule' && log.feedback?.data?.testId) {
      const test = await this.organizationTestRepository.findOne({
        where: { id: log.feedback.data.testId },
      });

      if (test) {
        log.feedback.data.test = test;
      }
    }

    return log;
  }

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
    const allJobs = await this.clientJobRepository.find({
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
    });

    if (!allJobs.length) {
      return [];
    }

    // Filter and score jobs based on framework matching
    const scoredJobs = allJobs
      .map((job) => {
        const score = this.agencyHiringService.calculateScore(developer, job);
        return { job, score };
      })
      // .filter(({ score }) => score > 0) // Only return jobs with matching frameworks
      .sort((a, b) =>
        filters.sortBy === 'score'
          ? b.score - a.score
          : new Date(b.job.updated_at || b.job.created_at).getTime() -
            new Date(a.job.updated_at || a.job.created_at).getTime(),
      ) // Sort by score descending
      .map(({ job }) => job);

    return scoredJobs;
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
    // const developer = session.user.entity;

    const pipelines = await this.pipelineRepository.find({
      where: {
        finished: false,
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
      },
    });

    if (!job) throw new BadRequestException('Job is required');

    return job;
  }

  async fetchTests(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<
    Array<
      OrganizationTestEntity & {
        deadline: Date | null;
        job: ClientJobEntity['id'] | null;
      }
    >
  > {
    const candidates = await this.pipelineCandidateRepository.find({
      where: {
        developer: { id: session.user.entity.id },
        pipeline: { finished: false },
      },
    });

    if (!candidates.length) return [];

    const statuses = await this.pipelineCandidateStatusRepository.find({
      where: {
        candidate: { id: In(candidates.map((candidate) => candidate.id)) },
        status: 'test_scheduled',
      },
    });

    if (!statuses.length) return [];

    const testSchedules = statuses.filter(
      (s) => s.feedback?.type === 'test-schedule' && !!s.feedback?.data,
    );

    const testIds = testSchedules.map((s) => s.feedback.data.testId);

    const tests = await this.organizationTestRepository.find({
      where: { id: In(testIds) },
    });

    const testsWithDeadline: Array<
      OrganizationTestEntity & {
        deadline: Date | null;
        job: ClientJobEntity['id'] | null;
      }
    > = [];

    tests.forEach((test) => {
      const deadline = testSchedules.find(
        (s) => s.feedback?.data?.testId === test.id,
      );

      testsWithDeadline.push({
        ...test,
        deadline: deadline?.feedback?.data?.date ?? null,
        job: deadline?.feedback?.data?.job ?? null,
      });
    });

    return testsWithDeadline.filter((test) => {
      return !!test.deadline && isBefore(new Date(), new Date(test.deadline));
    });
  }

  async fetchTest(
    testId: OrganizationTestEntity['id'],
    // candidateId: PipelineCandidateEntity['id'],
  ): Promise<OrganizationTestEntity> {
    const test = await this.organizationTestRepository.findOne({
      where: { id: testId },
      relations: {
        organization: true,
        files: true,
      },
    });

    if (!test) throw new BadRequestException('Test is not found');

    return test;
  }

  async fetchTestSubmissions(
    testId: OrganizationTestEntity['id'],
    jobId: ClientJobEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<PipelineCandidateStatusEntity[]> {
    const logs = await this.pipelineCandidateStatusRepository.find({
      where: { candidate: { id: candidateId }, status: 'test_scheduled' },
    });

    const submissions = logs.filter(
      (log) =>
        log.feedback?.type === 'test-submitted' &&
        log.feedback?.data?.test_id === testId &&
        log.feedback?.data?.job_id === jobId,
    );

    return submissions;
  }

  async fetchMsisdn(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<string> {
    const developer = await this.developerRepository.findOne({
      where: { id: session.user.entity.id },
      relations: {
        profile: true,
      },
    });

    if (!developer) throw new BadRequestException('Developer is required');

    const profile = developer.profile;

    if (!profile)
      throw new BadRequestException('Developer profile is required');

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
    });

    return profile.phonenumber ?? candidate?.phonenumber;
  }
}

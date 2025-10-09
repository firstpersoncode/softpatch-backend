import { BadRequestException, Injectable } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { ClientJobEntity } from 'src/entities/client/client_job.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import {
  PipelineCandidateStatusEntity,
  PipelineCandidateStatusRepository,
} from 'src/entities/pipeline/pipeline_candidate-status.entity';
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
import { SkillTestRepository } from 'src/entities/skill-test/skill-test.entity';
import { In } from 'typeorm';
@Injectable()
export class DeveloperHiringService {
  constructor(
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly organizationTestRepository: OrganizationTestRepository,
    private readonly pipelineCandidateStatusRepository: PipelineCandidateStatusRepository,
    private readonly scheduleSlotRepository: ScheduleSlotRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly clientRepository: ClientRepository,
    private readonly skillTestRepository: SkillTestRepository,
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
  ): Promise<
    Array<PipelineCandidateEntity & { schedules: ScheduleSlotEntity[] }>
  > {
    const res = [];

    const candidates = await this.pipelineCandidateRepository.find({
      where: {
        developer: { id: session.user.entity.id },
        job: { id: jobId },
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

    if (!candidates.length)
      throw new BadRequestException('Candidates not found');

    for (const candidate of candidates) {
      delete candidate.developer.user.password;
      const candidateLogs = [];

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

        candidateLogs.push(log);
      }

      candidate.logs = candidateLogs;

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

      res.push({ ...candidate, schedules });
    }

    return res;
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

    if (
      log.feedback?.type === 'test-schedule' &&
      log.feedback?.data?.method !== 'system' &&
      log.feedback?.data?.testId
    ) {
      const test = await this.organizationTestRepository.findOne({
        where: { id: log.feedback.data.testId },
      });

      if (test) {
        log.feedback.data.test = test;
      }
    } else if (
      log.feedback?.type === 'test-schedule' &&
      log.feedback?.data?.method === 'system' &&
      log.feedback?.data?.testIds
    ) {
      const tests = await this.skillTestRepository.find({
        where: { id: In(log.feedback.data.testIds) },
      });

      if (tests) {
        log.feedback.data.tests = tests;
      }
    }

    return log;
  }

  async fetchTest(
    testId: OrganizationTestEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<OrganizationTestEntity & { candidate: PipelineCandidateEntity }> {
    const test = await this.organizationTestRepository.findOne({
      where: { id: testId },
      relations: {
        organization: true,
        files: true,
      },
    });

    if (!test) throw new BadRequestException('Test is not found');

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        job: {
          client: {
            profile: true,
          },
        },
        logs: true,
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is not found');

    return { ...test, candidate };
  }
}

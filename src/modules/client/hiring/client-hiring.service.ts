import { Injectable, NotFoundException } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
// import { PipelineRepository } from 'src/entities/pipeline/pipeline.entity';
import { ClientJobEntity } from 'src/entities/client/client_job.entity';
import {
  PipelineEntity,
  PipelineRepository,
} from 'src/entities/pipeline/pipeline.entity';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import { ClientEntity } from 'src/entities/client/client.entity';
import { AgencyHiringService } from 'src/modules/agency/hiring/agency-hiring.service';
import {
  OrganizationTestEntity,
  OrganizationTestRepository,
} from 'src/entities/organization/organization_test.entity';
import { In } from 'typeorm';
import {
  ScheduleSlotEntity,
  ScheduleSlotRepository,
} from 'src/entities/schedule/schedule_slot.entity';

@Injectable()
export class ClientHiringService {
  constructor(
    private readonly pipelineRepository: PipelineRepository,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly agencyHiringService: AgencyHiringService,
    private readonly organizationTestRepository: OrganizationTestRepository,
    private readonly scheduleSlotRepository: ScheduleSlotRepository,
  ) {}

  async getPipelines(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
  ): Promise<PipelineEntity[]> {
    const client = session.user.entity;

    const pipelines = await this.pipelineRepository.find({
      where: {
        jobs: { client: { id: client.id } },
        finished: false,
        candidates: {
          job: { client: { id: client.id } },
        },
      },
      relations: {
        jobs: true,
        candidates: {
          logs: true,
        },
        organization: true,
        owner: {
          profile: true,
        },
      },
    });

    return pipelines;
  }

  async getFinishedPipelines(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
  ): Promise<PipelineEntity[]> {
    const client = session.user.entity;

    return this.pipelineRepository.find({
      where: {
        jobs: { client: { id: client.id } },
        finished: true,
        candidates: {
          job: { client: { id: client.id } },
        },
      },
      relations: {
        candidates: true,
        jobs: true,
      },
    });
  }

  async getPipeline(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    pipelineId: PipelineEntity['id'],
  ): Promise<PipelineEntity> {
    const client = session.user.entity;

    const pipeline = await this.pipelineRepository.findOne({
      where: {
        id: pipelineId,
        jobs: { client: { id: client.id } },
        candidates: {
          job: { client: { id: client.id } },
        },
      },
      relations: {
        jobs: {
          client: {
            profile: true,
          },
          frameworks: true,
          optional_frameworks: true,
          files: true,
        },
        candidates: {
          job: true,
        },
        organization: true,
        owner: {
          profile: true,
        },
      },
    });

    if (!pipeline) {
      throw new NotFoundException('Pipeline not found');
    }

    return pipeline;
  }

  async getPipelineCandidates(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    pipelineId: PipelineEntity['id'],
    jobId: ClientJobEntity['id'],
  ): Promise<PipelineCandidateEntity[]> {
    const client = session.user.entity;

    const candidates = await this.pipelineCandidateRepository.find({
      where: {
        pipeline: { id: pipelineId, jobs: { client: { id: client.id } } },
        job: {
          id: jobId,
        },
      },
      relations: {
        pipeline: {
          organization: true,
        },
        job: {
          frameworks: true,
          optional_frameworks: true,
        },
        // status: true,
        logs: true,
        developer: {
          profile: true,
          setting: true,
          employments: {
            job: {
              client: { profile: true },
              frameworks: true,
            },
          },
          user: true,
          skills: {
            framework: true,
          },
          experiences: {
            frameworks: true,
          },
          projects: {
            frameworks: true,
          },
          educations: true,
          certifications: true,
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

    // delete developer password
    candidates.forEach((candidate) => {
      delete candidate.developer.user.password;
    });

    const candidatesWithSchedules: Array<
      PipelineCandidateEntity & {
        schedules: ScheduleSlotEntity[];
      }
    > = [];

    for (const candidate of candidates) {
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

      candidatesWithSchedules.push({ ...candidate, schedules });
    }

    const groupByJob = candidates.reduce((acc, candidate) => {
      const jobId = candidate.job.id;
      if (!acc[jobId]) {
        acc[jobId] = [];
      }
      acc[jobId].push(candidate);
      return acc;
    }, {});

    const rankedCandidates: PipelineCandidateEntity[] = [];

    for (const jobId of Object.keys(groupByJob)) {
      const job = groupByJob[jobId][0].job;
      const developers = groupByJob[jobId].map(
        (candidate: PipelineCandidateEntity) => ({
          ...candidate.developer,
          organization: candidate.pipeline.organization,
        }),
      );
      const rankedDevelopers = await this.agencyHiringService.rankCandidates(
        job,
        developers,
        // false,
      );

      // match candidate with ranked developer
      const matchedCandidates = rankedDevelopers.map((developer) => {
        const candidate = groupByJob[jobId].find(
          (c: PipelineCandidateEntity) => c.developer.id === developer.id,
        );
        return { ...candidate, developer };
      });

      rankedCandidates.push(...matchedCandidates);
    }

    return rankedCandidates.map((c, i) => ({ ...c, rank: i + 1 }));
  }

  async getCandidate(
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<PipelineCandidateEntity & { schedules: ScheduleSlotEntity[] }> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
      relations: {
        job: {
          client: {
            profile: true,
          },
          frameworks: true,
          optional_frameworks: true,
        },
        // status: {
        //   owner: true,
        // },
        logs: {
          owner: true,
        },
        notes: {
          owner: true,
          files: true,
        },
        developer: {
          profile: true,
          setting: true,
          employments: {
            job: {
              client: { profile: true },
              frameworks: true,
            },
          },
          user: true,
          educations: true,
          certifications: true,
          skills: {
            framework: true,
          },
          experiences: {
            frameworks: true,
          },
          projects: {
            frameworks: true,
          },
        },
      },
      order: {
        logs: {
          created_at: 'ASC',
        },
        notes: {
          created_at: 'ASC',
        },
      },
    });

    // delete developer password
    delete candidate.developer.user.password;

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    const schedules = await this.scheduleSlotRepository.find({
      where: {
        developer: {
          id: candidate.developer.id,
        },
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

  async getCandidateTests(
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<OrganizationTestEntity[]> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
      relations: {
        developer: {
          organizations: true,
        },
      },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    const organizations = candidate.developer.organizations;

    if (!organizations.length) {
      return [];
    }

    const where: any = {
      organization: { id: In(organizations.map((o) => o.id)) },
    };

    return this.organizationTestRepository.find({
      where,
    });
  }
}

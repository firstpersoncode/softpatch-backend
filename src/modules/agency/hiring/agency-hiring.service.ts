import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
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
import { FrameworkEntity } from 'src/entities/framework.entity';
import {
  PipelineEntity,
  PipelineRepository,
} from 'src/entities/pipeline/pipeline.entity';
import { And, ILike, In, IsNull, MoreThan, Not } from 'typeorm';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import {
  PipelineCandidateStatusEntity,
  PipelineCandidateStatusRepository,
} from 'src/entities/pipeline/pipeline_candidate-status.entity';
import { isBefore } from 'date-fns';
import {
  ScheduleSlotEntity,
  ScheduleSlotRepository,
} from 'src/entities/schedule/schedule_slot.entity';
import { OrganizationEntity } from 'src/entities/organization/organization.entity';
import { OrganizationDeveloperProfileRepository } from 'src/entities/organization/organization_developer_profile.entity';
import {
  PipelineCandidateNoteEntity,
  PipelineCandidateNoteRepository,
} from 'src/entities/pipeline/pipeline_candidate-note.entity';
@Injectable()
export class AgencyHiringService {
  constructor(
    private readonly pipelineRepository: PipelineRepository,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly clientJobRepository: ClientJobRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly scheduleSlotRepository: ScheduleSlotRepository,
    private readonly organizationProfileRepository: OrganizationDeveloperProfileRepository,
    private readonly pipelineCandidateStatusRepository: PipelineCandidateStatusRepository,
    private readonly pipelineCandidateNoteRepository: PipelineCandidateNoteRepository,
  ) {}

  async listMatchedJobs(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
    term: string,
  ): Promise<ClientJobEntity[]> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      return [];
    }

    let jobIds: number[] = [];

    if (pipelineId) {
      const pipeline = await this.pipelineRepository.findOne({
        where: { id: pipelineId },
        relations: {
          jobs: true,
        },
      });

      if (!pipeline) {
        throw new NotFoundException('Pipeline not found');
      }

      jobIds = pipeline.jobs.map((job) => job.id);
    }

    // Get all jobs first
    const allJobs = await this.clientJobRepository.find({
      where: term
        ? [
            {
              title: ILike(`%${term}%`),
              ...(jobIds.length > 0 ? { id: Not(In(jobIds)) } : {}),
            },
            {
              client: { profile: { company_name: ILike(`%${term}%`) } },
              ...(jobIds.length > 0 ? { id: Not(In(jobIds)) } : {}),
            },
            {
              frameworks: {
                name: ILike(`%${term}%`),
              },
              ...(jobIds.length > 0 ? { id: Not(In(jobIds)) } : {}),
            },
            {
              optional_frameworks: {
                name: ILike(`%${term}%`),
              },
              ...(jobIds.length > 0 ? { id: Not(In(jobIds)) } : {}),
            },
          ]
        : jobIds.length > 0
          ? { id: Not(In(jobIds)) }
          : undefined,
      relations: {
        frameworks: true,
        optional_frameworks: true,
        client: { profile: true },
        files: true,
      },
    });

    if (allJobs.length === 0) {
      return [];
    }

    // Get all developers in this agency with full relations
    const developers = await this.developerRepository.find({
      where: {
        organizations: { id: organization.id },
        user: { active: true },
        // profile: { id: Not(IsNull()) },
      },
      relations: {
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
          history: {
            tags: true,
            skillTest: {
              frameworks: true,
            },
          },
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
    });

    if (developers.length === 0) {
      return [];
    }

    developers.forEach((developer) => {
      delete developer.user.password;
    });

    // Process each job to find matching developers
    const jobsWithDevelopers = [];

    for (const job of allJobs) {
      const rankedCandidates = await this.rankCandidates(
        job,
        developers.map((dev) => ({ ...dev, organization })),
        // false,
      );

      if (rankedCandidates.length > 0) {
        jobsWithDevelopers.push({
          ...job,
          developers: rankedCandidates,
          developerCount: rankedCandidates.length,
        });
      }
    }

    // Sort by developer count (most matches first)
    return jobsWithDevelopers.sort(
      (a, b) => b.developerCount - a.developerCount,
    );
  }

  async getJobPipelines(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    jobId: ClientJobEntity['id'],
  ): Promise<PipelineEntity[]> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      return [];
    }

    return this.pipelineRepository.find({
      where: {
        organization: { id: organization.id },
        jobs: { id: jobId },
        finished: false,
      },
      relations: {
        candidates: true,
        owner: {
          profile: true,
        },
      },
    });
  }

  async addPipelineToJob(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    jobId: ClientJobEntity['id'],
    pipelineId: PipelineEntity['id'],
    candidateIds: DeveloperEntity['id'][],
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      throw new BadRequestException('Organization is required');
    }

    const job = await this.clientJobRepository.findOne({
      where: { id: jobId },
    });

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    const pipeline = await this.pipelineRepository.findOne({
      where: {
        organization: { id: organization.id },
        id: pipelineId,
      },
      relations: {
        jobs: true,
        candidates: true,
      },
    });

    if (!pipeline) {
      throw new NotFoundException('Pipeline not found');
    }

    const existingJob = pipeline.jobs.find((j) => j.id === job.id);
    if (existingJob) {
      throw new BadRequestException('Job already in pipeline');
    }

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const pipelineRepository = entityManager.getRepository(PipelineEntity);
        const pipelineCandidateRepository = entityManager.getRepository(
          PipelineCandidateEntity,
        );
        const pipelineCandidateStatusRepository = entityManager.getRepository(
          PipelineCandidateStatusEntity,
        );
        const newCandidates = [];
        const pipelineCandidates = pipeline.candidates;

        const currentCandidates = await pipelineCandidateRepository.find({
          where: {
            pipeline: { id: IsNull() },
            job: { id: job.id },
          },
        });

        if (currentCandidates.length > 0) {
          for (const candidate of currentCandidates) {
            candidate.pipeline = pipeline;
            pipelineCandidates.push(candidate);
            await pipelineCandidateRepository.update(candidate.id, {
              pipeline,
            });
          }
        } else {
          const candidates = await this.developerRepository.find({
            where: { id: In(candidateIds) },
          });

          for (const candidate of candidates) {
            const existingCandidate = newCandidates.find(
              (c) => c.developer.id === candidate.id && c.job.id === job.id,
            );

            if (existingCandidate) {
              continue;
            }

            const newCandidate = await pipelineCandidateRepository.save({
              job,
              pipeline,
              developer: candidate,
              logs: [],
              notes: [],
            });

            await pipelineCandidateStatusRepository.save({
              candidate: newCandidate,
              status: 'candidate',
              message: 'Selected as "Candidate"',
            });

            // newCandidate.status = status;
            // newCandidate.logs = [status];
            // await pipelineCandidateRepository.save(newCandidate);
            newCandidates.push(newCandidate);
          }
        }

        pipeline.jobs = [...pipeline.jobs, job];
        pipeline.candidates = [...pipelineCandidates, ...newCandidates];
        await pipelineRepository.save(pipeline);
      },
    );
  }

  async removePipelineFromJob(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    jobId: ClientJobEntity['id'],
    pipelineId: PipelineEntity['id'],
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      throw new BadRequestException('Organization is required');
    }

    const job = await this.clientJobRepository.findOne({
      where: { id: jobId },
    });
    if (!job) {
      throw new NotFoundException('Job not found');
    }

    const pipeline = await this.pipelineRepository.findOne({
      where: {
        id: pipelineId,
        organization: { id: organization.id },
      },
      relations: {
        jobs: true,
      },
    });

    if (!pipeline) {
      throw new NotFoundException('Pipeline not found');
    }

    const existingJob = pipeline.jobs.find((j) => j.id === job.id);
    if (!existingJob) {
      throw new BadRequestException('Job not in pipeline');
    }

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const pipelineRepository = entityManager.getRepository(PipelineEntity);
        const pipelineCandidateRepository = entityManager.getRepository(
          PipelineCandidateEntity,
        );

        pipeline.jobs = pipeline.jobs.filter((job) => job.id !== jobId);
        await pipelineRepository.save(pipeline);

        await pipelineCandidateRepository.update(
          {
            pipeline: { id: pipelineId },
            job: { id: jobId },
          },
          { pipeline: null },
        );
      },
    );
  }

  async getPipelines(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<PipelineEntity[]> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      return [];
    }

    const pipelines = await this.pipelineRepository.find({
      where: {
        organization: { id: organization.id },
        finished: false,
      },
      relations: {
        candidates: {
          logs: true,
        },
        jobs: true,
        owner: {
          profile: true,
        },
      },
    });

    return pipelines;
  }

  async getFinishedPipelines(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<PipelineEntity[]> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      return [];
    }

    return this.pipelineRepository.find({
      where: {
        organization: { id: organization.id },
        finished: true,
      },
      relations: {
        candidates: true,
        jobs: true,
      },
    });
  }

  async getPipeline(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
  ): Promise<PipelineEntity> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      throw new BadRequestException('Organization is required');
    }

    const pipeline = await this.pipelineRepository.findOne({
      where: {
        id: pipelineId,
        organization: { id: organization.id },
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
          developer: true,
          // logs: true,
          // status: true,
        },
        owner: {
          profile: true,
        },
      },
      // order: {
      //   candidates: {
      //     logs: { created_at: 'ASC' },
      //   },
      // },
    });

    // delete developer password
    // pipeline.candidates.forEach((candidate) => {
    //   delete candidate.developer.user.password;
    // });

    if (!pipeline) {
      throw new NotFoundException('Pipeline not found');
    }

    return pipeline;
  }

  async finishPipeline(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      throw new BadRequestException('Organization is required');
    }

    let pipeline: PipelineEntity;

    const agencyRoles = agency.roles;

    if (
      agencyRoles.some(
        (role) => role.role === 'leader' || role.role === 'manager',
      )
    ) {
      pipeline = await this.pipelineRepository.findOne({
        where: { id: pipelineId, organization: { id: organization.id } },
        relations: {
          candidates: {
            developer: true,
          },
        },
      });
    } else {
      pipeline = await this.pipelineRepository.findOne({
        where: {
          id: pipelineId,
          organization: { id: organization.id },
          owner: { id: agency.id },
        },
        relations: {
          candidates: {
            developer: true,
          },
        },
      });
    }

    if (!pipeline) {
      throw new NotFoundException('Agency is not owner of this pipeline');
    }

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const pipelineRepository = entityManager.getRepository(PipelineEntity);
        const scheduleSlotRepository =
          entityManager.getRepository(ScheduleSlotEntity);

        await pipelineRepository.update(
          { id: pipeline.id },
          { finished: true, finished_at: pipeline.finished_at ?? new Date() },
        );

        const candidates = pipeline.candidates;

        for (const candidate of candidates) {
          await scheduleSlotRepository.delete({
            developer: { id: candidate.developer.id },
          });
        }
      },
    );
  }

  async resumePipeline(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      throw new BadRequestException('Organization is required');
    }

    await this.pipelineRepository.update(
      {
        id: pipelineId,
        organization: { id: organization.id },
        finished: true,
        finished_at: Not(IsNull()),
        end_date: And(Not(IsNull()), MoreThan(new Date())),
      },
      { finished: false, finished_at: null },
    );
  }

  async createPipeline(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    body: any,
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      throw new BadRequestException('Organization is required');
    }

    await this.pipelineRepository.save({
      ...body,
      organization,
      owner: agency,
    });
  }

  async deletePipeline(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      throw new BadRequestException('Organization is required');
    }

    let pipeline: PipelineEntity;

    const agencyRoles = agency.roles;
    if (
      agencyRoles.some(
        (role) => role.role === 'leader' || role.role === 'manager',
      )
    ) {
      pipeline = await this.pipelineRepository.findOne({
        where: { id: pipelineId, organization: { id: organization.id } },
      });
    } else {
      pipeline = await this.pipelineRepository.findOne({
        where: {
          id: pipelineId,
          organization: { id: organization.id },
          owner: { id: agency.id },
        },
      });
    }

    if (!pipeline) {
      throw new NotFoundException('Agency is not owner of this pipeline');
    }

    await this.pipelineRepository.delete({
      id: pipeline.id,
    });
  }

  async getCandidates(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
    term: string,
  ): Promise<DeveloperEntity[]> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      throw new BadRequestException('Organization is required');
    }

    const pipeline = await this.pipelineRepository.findOne({
      where: { id: pipelineId, organization: { id: organization.id } },
      relations: {
        jobs: {
          frameworks: true,
          optional_frameworks: true,
        },
        candidates: {
          developer: true,
          job: true,
        },
      },
    });

    if (!pipeline) {
      throw new NotFoundException('Pipeline not found');
    }

    const where: any = {
      organizations: { id: organization.id },
      user: { active: true },
      // id: Not(In(pipeline.candidates.map((c) => c.developer.id))),
      // employments: {
      //   job: {
      //     id: Not(In(jobs.map((job) => job.id))),
      //   },
      // },
    };

    const developers = await this.developerRepository.find({
      where: term
        ? [
            {
              ...where,
              profile: { name: ILike(`%${term}%`) },
            },
            {
              ...where,
              user: { ...where.user, username: ILike(`%${term}%`) },
              // profile: { id: Not(IsNull()) },
            },
          ]
        : {
            ...where,
            // profile: { id: Not(IsNull()) },
          },
      relations: {
        user: true,
        profile: true,
        setting: true,
        employments: {
          job: {
            client: { profile: true },
            frameworks: true,
          },
        },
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
    });

    // delete developer password
    developers.forEach((developer) => {
      delete developer.user.password;
    });

    const jobs = pipeline.jobs;

    const rankedDevelopers: DeveloperEntity[] = [];
    for (const job of jobs) {
      const rankedCandidates = await this.rankCandidates(
        job,
        developers.map((dev) => ({ ...dev, organization })),
        // false,
      );
      if (rankedCandidates.length > 0) {
        rankedDevelopers.push(...rankedCandidates);
      }
    }

    // remove duplicates
    const uniqueDevelopers = new Map();
    rankedDevelopers.forEach((dev) => {
      uniqueDevelopers.set(dev.id, dev);
    });

    return Array.from(uniqueDevelopers.values()).filter((dev) => {
      const matchedCandidates = pipeline.candidates.filter(
        (c) => c.developer?.id === dev.id,
      );

      const _jobs = jobs.filter(
        (j) => !dev.employments?.map((e) => e.job.id).includes(j.id),
      );

      const availableJobs = _jobs.filter(
        (j) => !matchedCandidates.map((c) => c.job.id).includes(j.id),
      );

      return availableJobs.length > 0;
    });
  }

  async listAvailableJobsForCandidate(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
    candidateId: DeveloperEntity['id'],
  ): Promise<ClientJobEntity[]> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      throw new BadRequestException('Organization is required');
    }

    const pipeline = await this.pipelineRepository.findOne({
      where: { id: pipelineId, owner: { id: agency.id } },
      relations: {
        candidates: {
          developer: true,
          job: true,
        },
        jobs: true,
      },
    });

    if (!pipeline) {
      throw new NotFoundException('Pipeline not found');
    }

    const candidate = await this.developerRepository.findOne({
      where: { id: candidateId, organizations: { id: organization.id } },
      relations: {
        employments: {
          job: true,
        },
      },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    const availableJobs = pipeline.jobs.filter((job) => {
      const existingCandidate = pipeline.candidates.find(
        (c) => c.developer.id === candidate.id && c.job.id === job.id,
      );

      const isInEmployments = candidate.employments.some(
        (employment) => employment.job.id === job.id,
      );

      return !existingCandidate && !isInEmployments;
    });

    return availableJobs;
  }

  async addCandidateToPipeline(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
    jobId: ClientJobEntity['id'],
    candidateId: DeveloperEntity['id'],
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      throw new BadRequestException('Organization is required');
    }

    const pipeline = await this.pipelineRepository.findOne({
      where: { id: pipelineId, organization: { id: organization.id } },
      relations: {
        candidates: {
          developer: true,
          job: true,
        },
      },
    });

    if (!pipeline) {
      throw new NotFoundException('Pipeline not found');
    }

    const candidate = await this.developerRepository.findOne({
      where: { id: candidateId, organizations: { id: organization.id } },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    const job = await this.clientJobRepository.findOne({
      where: { id: jobId },
    });

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    const existingCandidate = pipeline.candidates.find(
      (c) => c.developer.id === candidate.id && c.job.id === job.id,
    );

    if (existingCandidate) {
      throw new BadRequestException('Candidate already in pipeline');
    }

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const pipelineCandidateRepository = entityManager.getRepository(
          PipelineCandidateEntity,
        );
        const pipelineCandidateStatusRepository = entityManager.getRepository(
          PipelineCandidateStatusEntity,
        );

        const newCandidate = await pipelineCandidateRepository.save({
          pipeline,
          job,
          developer: candidate,
          logs: [],
          notes: [],
        });

        await pipelineCandidateStatusRepository.save({
          candidate: newCandidate,
          status: 'candidate',
          message: 'Selected as "Candidate"',
        });
      },
    );
  }

  async getPipelineCandidates(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
    jobId: ClientJobEntity['id'],
  ): Promise<PipelineCandidateEntity[]> {
    const agency = session.user.entity;
    const organization = agency.organization;

    const candidates = await this.pipelineCandidateRepository.find({
      where: {
        pipeline: { id: pipelineId, organization: { id: organization.id } },
        job: {
          id: jobId,
        },
      },
      relations: {
        job: true,
        developer: {
          user: true,
          profile: true,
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
        logs: true,
      },
      order: { logs: { created_at: 'ASC' } },
    });

    if (!candidates.length) {
      return [];
    }

    candidates.forEach((candidate) => {
      delete candidate.developer.user.password;
    });

    // const candidatesWithSchedules: Array<
    //   PipelineCandidateEntity & {
    //     schedules: ScheduleSlotEntity[];
    //   }
    // > = [];

    // for (const candidate of candidates) {
    //   const schedules = await this.scheduleSlotRepository.find({
    //     where: {
    //       developer: { id: candidate.developer.id },
    //     },
    //     relations: {
    //       schedule: {
    //         client: {
    //           profile: true,
    //         },
    //         agency: {
    //           organization: true,
    //           profile: true,
    //         },
    //       },
    //     },
    //   });

    //   candidatesWithSchedules.push({ ...candidate, schedules });
    // }

    // const groupByJob = candidates.reduce((acc, candidate) => {
    //   const jobId = candidate.job.id;
    //   if (!acc[jobId]) {
    //     acc[jobId] = [];
    //   }
    //   acc[jobId].push(candidate);
    //   return acc;
    // }, {});

    // const rankedCandidates: PipelineCandidateEntity[] = [];

    // for (const jobId of Object.keys(groupByJob)) {
    //   const job = groupByJob[jobId][0].job;
    //   const developers = groupByJob[jobId].map(
    //     (candidate: PipelineCandidateEntity) => ({
    //       ...candidate.developer,
    //       organization,
    //     }),
    //   );
    //   const rankedDevelopers = await this.rankCandidates(
    //     job,
    //     developers,
    //     false,
    //   );

    //   // match candidate with ranked developer
    //   const matchedCandidates = rankedDevelopers.map((developer) => {
    //     const candidate = groupByJob[jobId].find(
    //       (c: PipelineCandidateEntity) => c.developer.id === developer.id,
    //     );
    //     return { ...candidate, developer };
    //   });

    //   rankedCandidates.push(...matchedCandidates);
    // }

    // return rankedCandidates.map((c, i) => ({ ...c, rank: i + 1 }));

    return candidates;
  }

  async resyncCandidatesInPipeline(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
  ): Promise<void> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization) {
      throw new BadRequestException('Organization is required');
    }

    const pipeline = await this.pipelineRepository.findOne({
      where: { id: pipelineId, organization: { id: organization.id } },
      relations: {
        jobs: {
          frameworks: true,
          optional_frameworks: true,
        },
        candidates: {
          job: true,
          developer: true,
        },
      },
    });

    if (!pipeline) {
      throw new NotFoundException('Pipeline not found');
    }

    const jobs = pipeline.jobs;

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const pipelineCandidateRepository = entityManager.getRepository(
          PipelineCandidateEntity,
        );
        const pipelineCandidateStatusRepository = entityManager.getRepository(
          PipelineCandidateStatusEntity,
        );

        for (const job of jobs) {
          const currentCandidates = pipeline.candidates.filter(
            (c) => c.job.id === job.id,
          );

          const candidates = await this.developerRepository.find({
            where:
              currentCandidates.length > 0
                ? {
                    id: Not(In(currentCandidates.map((c) => c.developer.id))),
                    organizations: { id: organization.id },
                    // profile: { id: Not(IsNull()) },
                  }
                : {
                    organizations: { id: organization.id },
                    // profile: { id: Not(IsNull()) },
                  },
            relations: {
              profile: true,
              setting: true,
              employments: {
                job: {
                  client: { profile: true },
                  frameworks: true,
                },
              },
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
          });

          if (!candidates.length) {
            continue;
          }

          const rankedCandidates = await this.rankCandidates(
            job,
            candidates.map((dev) => ({ ...dev, organization })),
          );

          if (!rankedCandidates.length) {
            continue;
          }

          for (const candidate of rankedCandidates) {
            const newCandidate = await pipelineCandidateRepository.save({
              pipeline,
              job,
              developer: candidate,
              logs: [],
              notes: [],
            });

            await pipelineCandidateStatusRepository.save({
              candidate: newCandidate,
              status: 'candidate',
              message: 'Selected as "Candidate"',
            });
          }
        }
      },
    );
  }

  async getCandidate(
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<PipelineCandidateEntity> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
      relations: {
        job: true,
        developer: true,
      },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    return candidate;
  }

  async getCandidateLogs(
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<PipelineCandidateStatusEntity[]> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    const logs = await this.pipelineCandidateStatusRepository.find({
      where: { candidate: { id: candidate.id } },
      relations: {
        owner: true,
      },
      order: {
        created_at: 'ASC',
      },
    });

    logs.forEach((log) => {
      if (!!log.owner) delete log.owner.password;
    });

    return logs;
  }

  async getCandidateNotes(
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<PipelineCandidateNoteEntity[]> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    const notes = await this.pipelineCandidateNoteRepository.find({
      where: { candidate: { id: candidate.id } },
      relations: {
        owner: true,
        files: true,
      },
      order: {
        created_at: 'ASC',
      },
    });

    notes.forEach((note) => {
      if (!!note.owner) delete note.owner.password;
    });

    return notes;
  }

  async getCandidateSchedules(
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<ScheduleSlotEntity[]> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: true,
      },
    });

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

    return schedules;
  }

  async getCandidateScore(
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<number> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: true,
        job: {
          frameworks: true,
          optional_frameworks: true,
        },
      },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    const developer = await this.developerRepository.findOne({
      where: { id: candidate.developer.id },
      relations: {
        profile: true,
        setting: true,
        employments: {
          job: {
            client: { profile: true },
            frameworks: true,
          },
        },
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
    });

    if (!developer) {
      throw new NotFoundException('Developer not found');
    }

    const [rankedCandidate] = await this.rankCandidates(
      candidate.job,
      [developer],
      false,
    );

    return rankedCandidate?.score || 0;
  }

  async getCandidateDetails(
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<DeveloperEntity> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: true,
      },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    const developer = await this.developerRepository.findOne({
      where: { id: candidate.developer.id },
      relations: {
        user: true,
        profile: true,
        setting: true,
        employments: {
          job: {
            client: { profile: true },
            frameworks: true,
          },
        },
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
    });

    if (!developer) {
      throw new NotFoundException('Developer not found');
    }

    delete developer.user.password;

    return developer;
  }

  async getCandidateJobDetails(
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<ClientJobEntity> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        job: true,
      },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    const job = await this.clientJobRepository.findOne({
      where: { id: candidate.job.id },
      relations: {
        client: {
          profile: true,
        },
        frameworks: true,
        optional_frameworks: true,
        files: true,
      },
    });

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    return job;
  }

  public async rankCandidates(
    job: ClientJobEntity,
    developers: Array<
      DeveloperEntity & { organization?: OrganizationEntity | null | undefined }
    >,
    filterUnmatched: boolean = true,
  ): Promise<Array<DeveloperEntity & { score: number }>> {
    const matchingDevelopers = [];

    // Check each developer against this job
    for (const developer of developers) {
      if (developer.employments.length && filterUnmatched) {
        const currentlyHired = developer.employments.find(
          (employment) =>
            employment.job.id === job.id &&
            employment.start_work_date &&
            (!employment.end_work_date ||
              isBefore(new Date(), new Date(employment.end_work_date))),
        );

        if (currentlyHired) {
          continue;
        }
      }
      // if (developer.setting?.status !== 'available') {
      //   continue;
      // }

      // Check experience requirement
      // if (
      //   filterUnmatched &&
      //   (!developer.profile?.years_of_experience ||
      //     developer.profile.years_of_experience < job.years_of_experience)
      // ) {
      //   continue;
      // }

      // Check if developer has matching frameworks
      const developerFrameworks = await this.getAllDeveloperFrameworks([
        developer,
      ]);

      const hasMatchingFramework = [
        ...job.frameworks,
        ...job.optional_frameworks,
      ].some((jobFramework) =>
        developerFrameworks.some(
          (devFramework) => devFramework.id === jobFramework.id,
        ),
      );

      if (hasMatchingFramework) {
        const score = await this.calculateScore(developer, job);
        matchingDevelopers.push({ ...developer, score });
      } else if (!filterUnmatched) {
        const score = await this.calculateScore(developer, job);
        matchingDevelopers.push({ ...developer, score });
      }
    }

    return matchingDevelopers.sort((a, b) => b.score - a.score);
  }

  public async getAllDeveloperFrameworks(
    developers: Array<
      DeveloperEntity & { organization?: OrganizationEntity | null | undefined }
    >,
  ): Promise<FrameworkEntity[]> {
    const allFrameworks: FrameworkEntity[] = [];

    for (const developer of developers) {
      // Get frameworks from current skills
      const currentSkills =
        developer.skills
          ?.filter((skill) => !!skill.framework)
          ?.map((skill) => skill.framework) || [];

      // Get frameworks from work experience
      const experienceSkills =
        developer.experiences
          ?.filter((experience) => !!experience.frameworks?.length)
          ?.map((experience) => experience.frameworks)
          .flat() || [];

      // Get frameworks from projects
      const projectSkills =
        developer.projects
          ?.filter((project) => !!project.frameworks?.length)
          ?.map((project) => project.frameworks)
          .flat() || [];

      // get frameworks from employments
      const employmentSkills =
        developer.employments
          ?.filter((employment) => !!employment.job?.frameworks?.length)
          ?.map((employment) => employment.job?.frameworks)
          .flat() || [];

      // Get frameworks specified by organization profile if any
      let orgSkills = [];
      if (developer.organization) {
        const organizationProfile =
          await this.organizationProfileRepository.findOne({
            where: {
              organization: { id: developer.organization.id },
              developer: { id: developer.id },
            },
            relations: {
              skills: {
                framework: true,
              },
            },
          });

        if (organizationProfile?.skills?.length) {
          orgSkills = organizationProfile.skills
            .filter((s) => !!s.framework)
            .map((s) => s.framework);
        }
      }

      allFrameworks.push(
        ...currentSkills,
        // ...historyTags,
        // ...historySkills,
        ...experienceSkills,
        ...projectSkills,
        ...employmentSkills,
        ...orgSkills,
      );
    }

    return allFrameworks;
  }

  public async calculateScore(
    developer: DeveloperEntity & {
      organization?: OrganizationEntity | null | undefined;
    },
    job: ClientJobEntity,
  ): Promise<number> {
    let score =
      (developer.profile?.years_of_experience ?? 0) - job.years_of_experience;

    if (developer.profile?.country === job.location) {
      score += 25;
    }

    if (developer.profile?.nationality === job.location) {
      score += 25;
    }

    if (developer.setting?.work_setups.includes(job.work_setup)) {
      score += 25;
    }

    if (developer.setting?.job_arrangements.includes(job.job_arrangement)) {
      score += 25;
    }

    if (developer.setting?.timezones.includes(job.timezone)) {
      score += 25;
    }

    const jobFrameworkIds = new Set<number>(
      [...job.frameworks, ...job.optional_frameworks].map((f) => f.id),
    );

    // 1. Skill scores for matched frameworks
    const skillFrameworkBestScore = new Map<number, number>();
    developer.skills?.forEach((skill) => {
      const frameworkId = skill.framework?.id;
      if (frameworkId && jobFrameworkIds.has(frameworkId)) {
        const existing = skillFrameworkBestScore.get(frameworkId) ?? 0;
        if (skill.score > existing) {
          skillFrameworkBestScore.set(frameworkId, skill.score);
        }
      }
    });
    score += Array.from(skillFrameworkBestScore.values()).reduce(
      (sum, val) => sum + val,
      0,
    );

    // 2. Experience frameworks, 25 each
    const experienceFrameworkIds = new Set<number>();
    developer.experiences?.forEach((exp) => {
      exp.frameworks?.forEach((f) => {
        if (jobFrameworkIds.has(f.id)) experienceFrameworkIds.add(f.id);
      });
    });
    score += experienceFrameworkIds.size * 25;

    // 3. Project frameworks, 25 each
    const projectFrameworkIds = new Set<number>();
    developer.projects?.forEach((proj) => {
      proj.frameworks?.forEach((f) => {
        if (jobFrameworkIds.has(f.id)) projectFrameworkIds.add(f.id);
      });
    });
    score += projectFrameworkIds.size * 25;

    // 4. Employments, 6.25 each
    const employmentFrameworkIds = new Set<number>();
    developer.employments?.forEach((emp) => {
      emp.job?.frameworks?.forEach((f) => {
        if (jobFrameworkIds.has(f.id)) employmentFrameworkIds.add(f.id);
      });
    });
    score += employmentFrameworkIds.size * 6.25;

    // 5. Employments, reduce 25 points for each job
    score -= (developer.employments?.length ?? 0) * 25;

    if (developer.organization) {
      const orgFrameworkIds = new Set<number>();
      const organizationProfile =
        await this.organizationProfileRepository.findOne({
          where: {
            organization: { id: developer.organization.id },
            developer: { id: developer.id },
          },
          relations: {
            skills: {
              framework: true,
            },
          },
        });

      if (!!organizationProfile) {
        if (organizationProfile.location === job.location) {
          score += 25;
        }

        // 6. Organization profile skills, 25 each
        if (organizationProfile.skills?.length) {
          organizationProfile.skills.forEach((s) => {
            if (s.framework && jobFrameworkIds.has(s.framework.id)) {
              orgFrameworkIds.add(s.framework.id);
            }
          });

          score += orgFrameworkIds.size * 25;
        }
      }
    }

    return score;
  }
}

import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
// import { PipelineRepository } from 'src/entities/pipeline/pipeline.entity';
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
import { And, EntityManager, ILike, In, IsNull, MoreThan, Not } from 'typeorm';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import {
  PipelineCandidateStatusEntity,
  PipelineCandidateStatusRepository,
} from 'src/entities/pipeline/pipeline_candidate-status.entity';
import {
  PipelineCandidateNoteEntity,
  PipelineCandidateNoteRepository,
} from 'src/entities/pipeline/pipeline_candidate-note.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { PipelineCandidateNoteFileRepository } from 'src/entities/pipeline/pipeline_candidate-note-files.entity';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';

@Injectable()
export class AgencyHiringService {
  constructor(
    private readonly pipelineRepository: PipelineRepository,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly pipelineCandidateStatusRepository: PipelineCandidateStatusRepository,
    private readonly pipelineCandidateNoteRepository: PipelineCandidateNoteRepository,
    private readonly pipelineCandidateNoteFileRepository: PipelineCandidateNoteFileRepository,
    private readonly s3UploaderService: S3UploaderService,
    private readonly developerRepository: DeveloperRepository,
    private readonly clientJobRepository: ClientJobRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly sendgridService: SendgridService,
  ) {}

  async listMatchedJobs(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
    term: string,
  ): Promise<ClientJobEntity[]> {
    const agency = session.user.entity;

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
        agency: { id: agency.id },
        user: { active: true },
      },
      relations: {
        profile: true,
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
      const rankedCandidates = this.rankCandidates(job, developers);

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

    return this.pipelineRepository.find({
      where: {
        agency: { id: agency.id },
        jobs: { id: jobId },
        finished: false,
      },
      relations: {
        candidates: true,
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

    const job = await this.clientJobRepository.findOne({
      where: { id: jobId },
    });

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    const pipeline = await this.pipelineRepository.findOne({
      where: { agency: { id: agency.id }, id: pipelineId },
      relations: {
        agency: true,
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
        const {
          // clientJobRepository,
          pipelineRepository,
          pipelineCandidateRepository,
          pipelineCandidateStatusRepository,
        } = this.transactionalRepositories(entityManager);
        const newCandidates = [];
        const pipelineCandidates = pipeline.candidates;

        const currentCandidates = await pipelineCandidateRepository.find({
          where: {
            pipeline: IsNull(),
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
              status: null,
              logs: [],
              notes: [],
            });

            const status = await pipelineCandidateStatusRepository.save({
              candidate: newCandidate,
              status: 'candidate',
              message: 'Selected as "Candidate"',
            });

            newCandidate.status = status;
            newCandidate.logs = [status];
            await pipelineCandidateRepository.save(newCandidate);
            newCandidates.push(newCandidate);
          }
        }

        await pipelineRepository.update(pipeline.id, {
          jobs: [...pipeline.jobs, job],
          candidates: [...pipelineCandidates, ...newCandidates],
        });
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
    const job = await this.clientJobRepository.findOne({
      where: { id: jobId },
    });
    if (!job) {
      throw new NotFoundException('Job not found');
    }

    const pipeline = await this.pipelineRepository.findOne({
      where: { id: pipelineId, agency: { id: agency.id } },
      relations: {
        agency: true,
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
        const { pipelineRepository, pipelineCandidateRepository } =
          this.transactionalRepositories(entityManager);

        await pipelineRepository.update(pipeline.id, {
          jobs: pipeline.jobs.filter((job) => job.id !== jobId),
        });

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

    const pipelines = await this.pipelineRepository.find({
      where: { agency: { id: agency.id }, finished: false },
      relations: {
        candidates: true,
        jobs: true,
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

    return this.pipelineRepository.find({
      where: { agency: { id: agency.id }, finished: true },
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

    const pipeline = await this.pipelineRepository.findOne({
      where: { id: pipelineId, agency: { id: agency.id } },
      relations: {
        jobs: true,
        candidates: {
          job: true,
          status: true,
        },
      },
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

    await this.pipelineRepository.update(
      { id: pipelineId, agency: { id: agency.id } },
      { finished: true, finished_at: new Date() },
    );
  }

  async resumePipeline(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
  ): Promise<void> {
    const agency = session.user.entity;

    await this.pipelineRepository.update(
      {
        id: pipelineId,
        agency: { id: agency.id },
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

    await this.pipelineRepository.save({
      ...body,
      agency: { id: agency.id },
    });
  }

  async deletePipeline(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
  ): Promise<void> {
    const agency = session.user.entity;

    await this.pipelineRepository.delete({
      id: pipelineId,
      agency: { id: agency.id },
    });
  }

  async getCandidates(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    term: string,
  ): Promise<DeveloperEntity[]> {
    const agency = session.user.entity;

    const developers = await this.developerRepository.find({
      where: term
        ? [
            {
              agency: { id: agency.id },
              user: { active: true },
              profile: { name: ILike(`%${term}%`) },
            },
            {
              agency: { id: agency.id },
              user: { active: true, username: ILike(`%${term}%`) },
            },
          ]
        : {
            agency: { id: agency.id },
            user: { active: true },
          },
      relations: {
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
    });

    // delete developer password
    developers.forEach((developer) => {
      delete developer.user.password;
    });

    return developers;
  }

  async listAvailableJobsForCandidate(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
    candidateId: DeveloperEntity['id'],
  ): Promise<ClientJobEntity[]> {
    const agency = session.user.entity;

    const pipeline = await this.pipelineRepository.findOne({
      where: { id: pipelineId, agency: { id: agency.id } },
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
      where: { id: candidateId, agency: { id: agency.id } },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    const availableJobs = pipeline.jobs.filter((job) => {
      const existingCandidate = pipeline.candidates.find(
        (c) => c.developer.id === candidate.id && c.job.id === job.id,
      );

      return !existingCandidate;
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

    const pipeline = await this.pipelineRepository.findOne({
      where: { id: pipelineId, agency: { id: agency.id } },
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
      where: { id: candidateId, agency: { id: agency.id } },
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
        const {
          pipelineCandidateRepository,
          pipelineCandidateStatusRepository,
          pipelineRepository,
        } = this.transactionalRepositories(entityManager);

        const newCandidate = await pipelineCandidateRepository.save({
          pipeline,
          job,
          developer: candidate,
          status: null,
          logs: [],
          notes: [],
        });

        const status = await pipelineCandidateStatusRepository.save({
          candidate: newCandidate,
          status: 'candidate',
          message: 'Selected as "Candidate"',
        });

        newCandidate.status = status;
        newCandidate.logs = [status];
        await pipelineCandidateRepository.save(newCandidate);

        await pipelineRepository.update(pipeline.id, {
          candidates: [...pipeline.candidates, newCandidate],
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

    const candidates = await this.pipelineCandidateRepository.find({
      where: {
        pipeline: { id: pipelineId, agency: { id: agency.id } },
        job: {
          id: jobId,
        },
      },
      relations: {
        job: true,
        status: true,
        logs: true,
        developer: {
          profile: true,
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
        },
      },
    });

    // delete developer password
    candidates.forEach((candidate) => {
      delete candidate.developer.user.password;
    });

    return candidates;
  }

  async getCandidate(
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
  ): Promise<PipelineCandidateEntity> {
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
        status: {
          owner: true,
        },
        logs: {
          owner: true,
        },
        notes: {
          owner: true,
          files: true,
        },
        developer: {
          profile: true,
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
    });

    // delete developer password
    delete candidate.developer.user.password;

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    return candidate;
  }

  async updateCandidateStatus(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    status: PipelineCandidateStatusEntity['status'],
    message?: string,
  ): Promise<PipelineCandidateNoteEntity | null> {
    const STATUS_MESSAGES = {
      candidate: 'Change Candidate status to "Candidate"',
      reached_out: 'Change Candidate status to "Get in touch"',
      screening_scheduled: 'Change Candidate status to "Screening"',
      test_scheduled: 'Change Candidate status to "Skill Test"',
      shortlisted: 'Change Candidate status to "Shortlisted"',
      interview_scheduled: 'Change Candidate status to "Client Interview"',
      hired: 'Change Candidate status to "Hired"',
      rejected: 'Change Candidate status to "Rejected"',
    };

    const agency = session.user.entity;

    const pipeline = await this.pipelineRepository.findOne({
      where: { id: pipelineId, agency: { id: agency.id } },
    });

    if (!pipeline) {
      throw new NotFoundException('Pipeline not found');
    }

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
      relations: {
        status: true,
        logs: true,
      },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found');
    }

    return this.entityTransactionService.transaction<PipelineCandidateNoteEntity | null>(
      async (entityManager) => {
        const {
          pipelineCandidateStatusRepository,
          pipelineCandidateRepository,
          pipelineCandidateNoteRepository,
        } = this.transactionalRepositories(entityManager);

        const logStatus = await pipelineCandidateStatusRepository.save({
          candidate,
          status,
          owner: session.user,
          message: STATUS_MESSAGES[status],
        });

        await pipelineCandidateRepository.update(candidate.id, {
          status: logStatus,
          logs: [...candidate.logs, logStatus],
        });

        if (message) {
          const note = await pipelineCandidateNoteRepository.save({
            candidate,
            owner: session.user,
            message,
          });

          return note;
        }

        return null;
      },
    );
  }

  async addCandidateNote(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    message: string,
  ): Promise<PipelineCandidateNoteEntity> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    return this.pipelineCandidateNoteRepository.save({
      candidate: candidate,
      owner: session.user,
      message,
    });
  }

  async deleteCandidateNote(
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    noteId: PipelineCandidateNoteEntity['id'],
  ): Promise<void> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    await this.pipelineCandidateNoteRepository.delete({
      id: noteId,
      candidate: { id: candidate.id },
    });
  }

  async uploadNoteFiles(
    pipelineId: PipelineEntity['id'],
    candidateId: PipelineCandidateEntity['id'],
    noteId: number,
    files: any[],
  ): Promise<void> {
    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId, pipeline: { id: pipelineId } },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const note = await this.pipelineCandidateNoteRepository.findOne({
      where: { id: noteId, candidate: { id: candidate.id } },
    });

    if (!note) throw new BadRequestException('Note is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { pipelineCandidateNoteFileRepository } =
          this.transactionalRepositories(entityManager);

        if (files.length) {
          for (const file of files) {
            try {
              const fileLocation =
                await this.s3UploaderService.uploadFile(file);

              await pipelineCandidateNoteFileRepository.save({
                name: file.originalname,
                location: fileLocation,
                note,
              });
            } catch (err) {
              console.error(err);
            }
          }
        }
      },
    );

    // const uploader = this.uploader.bind(this);

    // const inTenSeconds = new Date(new Date().getTime() + 10 * 1000);
    // NodeSchedule.scheduleJob(inTenSeconds, () => {
    //   uploader(files, test);
    // });
  }

  private rankCandidates(
    job: ClientJobEntity,
    developers: DeveloperEntity[],
  ): { developer: DeveloperEntity; score: number }[] {
    const matchingDevelopers = [];

    // Check each developer against this job
    for (const developer of developers) {
      // Check experience requirement
      if (
        !developer.profile?.years_of_experience ||
        developer.profile.years_of_experience < job.years_of_experience
      ) {
        continue;
      }

      // Check if developer has matching frameworks
      const developerFrameworks = this.getAllDeveloperFrameworks([developer]);
      const hasMatchingFramework = [
        ...job.frameworks,
        ...job.optional_frameworks,
      ].some((jobFramework) =>
        developerFrameworks.some(
          (devFramework) => devFramework.id === jobFramework.id,
        ),
      );

      if (hasMatchingFramework) {
        const score = this.calculateScore(developer, job);
        matchingDevelopers.push({ ...developer, score });
      }
    }

    return matchingDevelopers.sort((a, b) => b.score - a.score);
  }

  private getAllDeveloperFrameworks(
    developers: DeveloperEntity[],
  ): FrameworkEntity[] {
    const allFrameworks: FrameworkEntity[] = [];

    developers.forEach((developer) => {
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

      allFrameworks.push(
        ...currentSkills,
        // ...historyTags,
        // ...historySkills,
        ...experienceSkills,
        ...projectSkills,
      );
    });

    return allFrameworks;
  }

  private calculateScore(
    developer: DeveloperEntity,
    job: ClientJobEntity,
  ): number {
    let score = 0;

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

    return score;
  }

  // actions
  async sendReachedOutEmail(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
    message: {
      body: string;
      jobLink: string;
    },
  ): Promise<void> {
    const agency = session.user.entity;

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
        },
        logs: true,
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const developer = candidate.developer;

    if (!developer) throw new BadRequestException('Developer is required');

    const jobLink = `${process.env.APP_FRONTEND_DEVELOPER_URI}${message.jobLink}`;
    const body = message.body.replace('[jobLink]', jobLink);

    const emailTemplate = {
      subject: `New opportunity from ${agency.profile.company_name}`,
      to: developer.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">You have a new opportunity from ${agency.profile.company_name}!</p>
      <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px; white-space: pre-wrap;">${body}</div>
      `,
    };

    try {
      await this.sendgridService.send(emailTemplate as MailDataRequired);
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          pipelineCandidateStatusRepository,
          pipelineCandidateRepository,
        } = this.transactionalRepositories(entityManager);

        const logStatus = await pipelineCandidateStatusRepository.save({
          candidate,
          status: 'reached_out',
          owner: session.user,
          message: 'Reached out email sent',
        });

        await pipelineCandidateRepository.update(candidate.id, {
          status: logStatus,
          logs: [...candidate.logs, logStatus],
        });
      },
    );
  }

  async scheduleScreening(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    candidateId: PipelineCandidateEntity['id'],
    schedule: {
      date: Date;
      time: string;
      timezone: string;
      method: 'phone' | 'video';
      link: string;
    },
  ): Promise<void> {
    const agency = session.user.entity;

    const candidate = await this.pipelineCandidateRepository.findOne({
      where: { id: candidateId },
      relations: {
        developer: {
          user: true,
          profile: true,
        },
        pipeline: true,
        logs: true,
      },
    });

    if (!candidate) throw new BadRequestException('Candidate is required');

    const developer = candidate.developer;

    if (!developer) throw new BadRequestException('Developer is required');

    const pipeline = candidate.pipeline;

    if (!pipeline) throw new BadRequestException('Pipeline is required');

    const methodInstructions = {
      phone: `<p style="font-size:18px;">This initial screening will be conducted via phone call.</p>
      <p>Please check and provide your active phone number in this link below.</p>
      <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/openings/msisdn/${candidate.id}?msisdn=${developer.profile.phonenumber ?? candidate.phonenumber}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Confirm Phone Number</button></a></div>
      `,
      video: `<p style="font-size:18px;">This initial screening will be conducted via video call.</p>
      <p>Please use this link to join the video call.</p>
      <div style="margin-top:20px;">Video call link: <a style="color: #6E8F59; text-decoration: underline;" href="${schedule.link}" target="_blank">${schedule.link}</a></div>
      `,
    };

    const emailTemplate = {
      subject: `Screening scheduled for ${schedule.date}`,
      to: developer.user.username,
      html: `
      <div style="text-align: left;">
        <span style="vertical-align: middle;">
          <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
        </span>
        <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
      </div>
      <p style="text-align:center;font-size:24px;font-weight:600;">You have an initial screening scheduled.</p>
      <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Opportunity" style="display: block; margin: 0 auto;">
      <div style="margin-top: 20px;">
        <p style="font-size:18px;">${agency.profile.company_name} has scheduled an initial screening for you.</p>
        <p style="font-size:18px;font-weight:600;">Date: ${schedule.date}</p>
        <p style="font-size:18px;font-weight:600;">Time: ${schedule.time}</p>
        <p style="font-size:18px;font-weight:600;">Timezone: ${schedule.timezone}</p>
        <p style="font-size:18px;">Please check your calendar and confirm the screening time.</p>
        ${methodInstructions[schedule.method]}
        <p style="font-size:18px;">Add this event to your calendar and make sure you are available at the scheduled time.</p>
      </div>
      `,
    };

    try {
      await this.sendgridService.send(emailTemplate as MailDataRequired);
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const {
          pipelineCandidateStatusRepository,
          pipelineCandidateRepository,
        } = this.transactionalRepositories(entityManager);

        const logStatus = await pipelineCandidateStatusRepository.save({
          candidate,
          owner: session.user,
          status: 'screening_scheduled',
          feedback: {
            type: 'screening-schedule',
            date: schedule.date,
            time: schedule.time,
            timezone: schedule.timezone,
            method: schedule.method,
            link: schedule.link,
          },
          message: 'Screening scheduled',
        });

        await pipelineCandidateRepository.update(candidate.id, {
          status: logStatus,
          logs: [...candidate.logs, logStatus],
        });
      },
    );
  }

  // async assignSkillTest(
  //   session: SessionEntity & {
  //     user: UserEntity<AgencyEntity>;
  //   },
  //   candidateId: PipelineCandidateEntity['id'],

  // ): Promise<void> {

  // }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      pipelineRepository: this.pipelineRepository.transactional(entityManager),
      pipelineCandidateRepository:
        this.pipelineCandidateRepository.transactional(entityManager),
      pipelineCandidateStatusRepository:
        this.pipelineCandidateStatusRepository.transactional(entityManager),
      pipelineCandidateNoteRepository:
        this.pipelineCandidateNoteRepository.transactional(entityManager),
      pipelineCandidateNoteFileRepository:
        this.pipelineCandidateNoteFileRepository.transactional(entityManager),
      clientJobRepository:
        this.clientJobRepository.transactional(entityManager),
    };
  }
}

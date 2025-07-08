import { Injectable, NotFoundException } from '@nestjs/common';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
// import { PipelineRepository } from 'src/entities/pipeline/pipeline.entity';
import {
  ClientJobEntity,
  ClientJobRepository,
} from 'src/entities/client/client_job.entity';
import { DeveloperRepository } from 'src/entities/developer/developer.entity';
import {
  PipelineEntity,
  PipelineRepository,
} from 'src/entities/pipeline/pipeline.entity';
import { EntityManager } from 'typeorm';
import {
  PipelineCandidateEntity,
  PipelineCandidateRepository,
} from 'src/entities/pipeline/pipeline_candidate.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { PipelineCandidateStatusRepository } from 'src/entities/pipeline/pipeline_candidate-status.entity';
import { PipelineCandidateNoteRepository } from 'src/entities/pipeline/pipeline_candidate-note.entity';
import { PipelineCandidateNoteFileRepository } from 'src/entities/pipeline/pipeline_candidate-note-files.entity';
import { ClientEntity } from 'src/entities/client/client.entity';
import { AgencyHiringService } from '../agency/agency-hiring.service';

@Injectable()
export class ClientHiringService {
  constructor(
    private readonly pipelineRepository: PipelineRepository,
    private readonly pipelineCandidateRepository: PipelineCandidateRepository,
    private readonly pipelineCandidateStatusRepository: PipelineCandidateStatusRepository,
    private readonly pipelineCandidateNoteRepository: PipelineCandidateNoteRepository,
    private readonly pipelineCandidateNoteFileRepository: PipelineCandidateNoteFileRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly clientJobRepository: ClientJobRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly agencyHiringService: AgencyHiringService,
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
        candidates: true,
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
        jobs: true,
        candidates: {
          job: true,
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
        job: {
          frameworks: true,
          optional_frameworks: true,
        },
        // status: true,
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
      order: {
        logs: {
          created_at: 'ASC',
        },
      },
    });

    // delete developer password
    candidates.forEach((candidate) => {
      delete candidate.developer.user.password;
    });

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
        (candidate: PipelineCandidateEntity) => candidate.developer,
      );
      const rankedDevelopers = this.agencyHiringService.rankCandidates(
        job,
        developers,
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

    return candidate;
  }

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

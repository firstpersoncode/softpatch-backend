import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, In } from 'typeorm';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import {
  OrganizationTestEntity,
  OrganizationTestRepository,
} from 'src/entities/organization/organization_test.entity';
import { OrganizationTestFileRepository } from 'src/entities/organization/organization_test-file.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { PipelineRepository } from 'src/entities/pipeline/pipeline.entity';
@Injectable()
export class DeveloperAgencyTestService {
  constructor(
    private readonly organizationTestRepository: OrganizationTestRepository,
    private readonly organizationTestFileRepository: OrganizationTestFileRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly pipelineRepository: PipelineRepository,
  ) {}

  async getTests(
    session: SessionEntity & { user: UserEntity<DeveloperEntity> },
  ): Promise<OrganizationTestEntity[]> {
    const developer = session.user.entity;

    const pipelines = await this.pipelineRepository.find({
      where: {
        candidates: {
          developer: { id: developer.id },
        },
        finished: false,
      },
      relations: {
        organization: true,
      },
    });

    if (pipelines.length === 0) return [];

    const organizationIds = pipelines.map(
      (pipeline) => pipeline.organization.id,
    );

    return this.organizationTestRepository.find({
      where: {
        organization: { id: In(organizationIds) },
      },
    });
  }

  async getTest(
    session: SessionEntity & { user: UserEntity<DeveloperEntity> },
    id: OrganizationTestEntity['id'],
  ): Promise<OrganizationTestEntity> {
    const developer = session.user.entity;

    const pipelines = await this.pipelineRepository.find({
      where: {
        candidates: {
          developer: { id: developer.id },
        },
        finished: false,
      },
      relations: {
        organization: true,
      },
    });

    if (pipelines.length === 0) throw new NotFoundException('Test not found');

    const organizationIds = pipelines.map(
      (pipeline) => pipeline.organization.id,
    );

    const test = await this.organizationTestRepository.findOne({
      where: { id, organization: { id: In(organizationIds) } },
      relations: {
        organization: true,
        files: true,
      },
    });

    if (!test) throw new NotFoundException('Test not found');

    return test;
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      organizationTestRepository:
        this.organizationTestRepository.transactional(entityManager),
      organizationTestFileRepository:
        this.organizationTestFileRepository.transactional(entityManager),
    };
  }
}

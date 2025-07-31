import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { EntityManager, ILike } from 'typeorm';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { AgencyTestDto } from '../agency.dtos';
import {
  OrganizationTestEntity,
  OrganizationTestRepository,
} from 'src/entities/organization/organization_test.entity';
import { OrganizationTestFileRepository } from 'src/entities/organization/organization_test-file.entity';

@Injectable()
export class AgencyTestService {
  constructor(
    private readonly organizationTestRepository: OrganizationTestRepository,
    private readonly organizationTestFileRepository: OrganizationTestFileRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly s3UploaderService: S3UploaderService,
  ) {}

  async getTests(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    search: string,
  ): Promise<OrganizationTestEntity[]> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization)
      throw new BadRequestException('Organization is required');

    const where: any = {
      organization: { id: organization.id },
    };

    if (search) {
      where.title = ILike(`%${search}%`);
    }

    return this.organizationTestRepository.find({
      where,
    });
  }

  async getTest(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    id: OrganizationTestEntity['id'],
  ): Promise<OrganizationTestEntity> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization)
      throw new BadRequestException('Organization is required');

    const test = await this.organizationTestRepository.findOne({
      where: { id, organization: { id: organization.id } },
      relations: {
        organization: true,
        files: true,
      },
    });

    if (!test) throw new NotFoundException('Test not found');

    return test;
  }

  async createTest(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    test: AgencyTestDto,
  ): Promise<OrganizationTestEntity> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization)
      throw new BadRequestException('Organization is required');

    return this.entityTransactionService.transaction<OrganizationTestEntity>(
      async (entityManager) => {
        const { organizationTestRepository } =
          this.transactionalRepositories(entityManager);

        const testEntity = await organizationTestRepository.save({
          title: test.title,
          description: test.description,
          urls: test.urls,
          organization,
        });

        return testEntity;
      },
    );
  }

  async updateTest(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    id: OrganizationTestEntity['id'],
    test: AgencyTestDto,
  ): Promise<OrganizationTestEntity> {
    const agency = session.user.entity;
    const organization = agency.organization;

    if (!organization)
      throw new BadRequestException('Organization is required');

    return this.entityTransactionService.transaction<OrganizationTestEntity>(
      async (entityManager) => {
        const { organizationTestRepository } =
          this.transactionalRepositories(entityManager);

        const testEntity = await organizationTestRepository.save({
          id,
          title: test.title,
          description: test.description,
          urls: test.urls,
          organization,
        });

        return testEntity;
      },
    );
  }

  async uploadTestFiles(testId: number, files: any[]): Promise<void> {
    const test = await this.organizationTestRepository.findOne({
      where: { id: testId },
    });

    if (!test) throw new BadRequestException('Test is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { organizationTestFileRepository } =
          this.transactionalRepositories(entityManager);

        if (files.length) {
          for (const file of files) {
            try {
              const fileLocation =
                await this.s3UploaderService.uploadFile(file);

              await organizationTestFileRepository.save({
                name: file.originalname,
                location: fileLocation,
                test,
              });
            } catch (err) {
              console.error(err);
            }
          }
        }
      },
    );
  }

  async deleteTest(id: OrganizationTestEntity['id']): Promise<void> {
    await this.organizationTestRepository.delete({
      id,
    });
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

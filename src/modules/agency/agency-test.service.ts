import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { EntityManager, ILike } from 'typeorm';
import {
  AgencyTestEntity,
  AgencyTestRepository,
} from 'src/entities/agency/agency_test.entity';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AgencyTestFileRepository } from 'src/entities/agency/agency_test-file.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { AgencyTestDto } from './agency.dtos';

@Injectable()
export class AgencyTestService {
  constructor(
    private readonly agencyTestRepository: AgencyTestRepository,
    private readonly agencyTestFileRepository: AgencyTestFileRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly s3UploaderService: S3UploaderService,
  ) {}

  async getTests(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    search: string,
  ): Promise<AgencyTestEntity[]> {
    const agency = session.user.entity;
    const where: any = {
      agency: { id: agency.id },
    };

    if (search) {
      where.title = ILike(`%${search}%`);
    }

    return this.agencyTestRepository.find({
      where,
    });
  }

  async getTest(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    id: AgencyTestEntity['id'],
  ): Promise<AgencyTestEntity> {
    const agency = session.user.entity;
    const test = await this.agencyTestRepository.findOne({
      where: { id, agency: { id: agency.id } },
      relations: {
        agency: true,
        files: true,
      },
    });

    if (!test) throw new NotFoundException('Test not found');

    return test;
  }

  async createTest(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    test: AgencyTestDto,
  ): Promise<AgencyTestEntity> {
    const agency = session.user.entity;

    return this.entityTransactionService.transaction<AgencyTestEntity>(
      async (entityManager) => {
        const { agencyTestRepository } =
          this.transactionalRepositories(entityManager);

        const testEntity = await agencyTestRepository.save({
          title: test.title,
          description: test.description,
          urls: test.urls,
          agency,
        });

        return testEntity;
      },
    );
  }

  async updateTest(
    session: SessionEntity & { user: UserEntity<AgencyEntity> },
    id: AgencyTestEntity['id'],
    test: AgencyTestDto,
  ): Promise<AgencyTestEntity> {
    const agency = session.user.entity;

    return this.entityTransactionService.transaction<AgencyTestEntity>(
      async (entityManager) => {
        const { agencyTestRepository } =
          this.transactionalRepositories(entityManager);

        const testEntity = await agencyTestRepository.save({
          id,
          title: test.title,
          description: test.description,
          urls: test.urls,
          agency,
        });

        return testEntity;
      },
    );
  }

  async uploadTestFiles(testId: number, files: any[]): Promise<void> {
    const test = await this.agencyTestRepository.findOne({
      where: { id: testId },
    });

    if (!test) throw new BadRequestException('Test is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { agencyTestFileRepository } =
          this.transactionalRepositories(entityManager);

        if (files.length) {
          for (const file of files) {
            try {
              const fileLocation =
                await this.s3UploaderService.uploadFile(file);

              await agencyTestFileRepository.save({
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

  async deleteTest(id: AgencyTestEntity['id']): Promise<void> {
    await this.agencyTestRepository.delete({
      id,
    });
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      agencyTestRepository:
        this.agencyTestRepository.transactional(entityManager),
      agencyTestFileRepository:
        this.agencyTestFileRepository.transactional(entityManager),
    };
  }
}

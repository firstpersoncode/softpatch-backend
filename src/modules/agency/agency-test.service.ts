import { BadRequestException, Injectable } from '@nestjs/common';
import { AgencyTestEntity } from 'src/entities/agency/agency_test.entity';
import { AgencyTestRepository } from 'src/repositories/agency/agency_test.repository';
import { SessionEntity } from 'src/entities/session.entity';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { UserEntity } from 'src/entities/user.entity';
import { EntityManager } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AgencyTestFileRepository } from 'src/repositories/agency/agency_test-file.repository';
import { CategoryRepository } from 'src/repositories/category.repository';
import { SkillTestDto } from './agency.dtos';
import { S3UploaderService } from 'src/services/s3-uploader.service';

@Injectable()
export class AgencyTestService {
  constructor(
    private readonly agencyTestRepository: AgencyTestRepository,
    private readonly agencyTestFileRepository: AgencyTestFileRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly s3UploaderService: S3UploaderService,
  ) {}

  async getTests(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<AgencyTestEntity[]> {
    const entity = session.user.entity;

    return this.agencyTestRepository.find({
      where: { agency: { id: entity.id } },
      relations: { category: true },
    });
  }

  async createTest(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    skillTest: SkillTestDto,
    files: any[],
  ): Promise<void> {
    const user = session.user.entity;

    if (!skillTest.category?.id)
      throw new BadRequestException('Category is required');

    const category = await this.categoryRepository.findOne({
      where: { id: skillTest.category.id },
    });

    if (!category) throw new BadRequestException('Category is required');

    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { agencyTestFileRepository, agencyTestRepository } =
          this.transactionalRepositories(entityManager);

        const test = await agencyTestRepository.save({
          title: skillTest.title,
          duration: skillTest.duration,
          category,
          agency: user,
        });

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

  // async createTest(
  //   session: SessionEntity & {
  //     user: UserEntity<AgencyEntity>;
  //   },
  //   body: SkillTestDto,
  // ): Promise<void> {
  //   const user = session.user.entity;

  //   if (!body.category?.id)
  //     throw new BadRequestException('Category is required');

  //   const category = await this.categoryRepository.findOne({
  //     where: { id: body.category.id },
  //   });

  //   if (!category) throw new BadRequestException('Category is required');

  //   await this.entityTransactionService.transaction<void>(
  //     async (entityManager) => {
  //       const { agencyTestFileRepository, agencyTestRepository } =
  //         this.transactionalRepositories(entityManager);

  //       const test = await agencyTestRepository.save({
  //         title: body.title,
  //         duration: body.duration,
  //         category,
  //         agency: user,
  //       });

  //       if (Array.isArray(body.files) && body.files.length) {
  //         for (const file of body.files) {
  //           await agencyTestFileRepository.save({
  //             name: file.originalname,
  //             location: file.location,
  //             test,
  //           });
  //         }
  //       }
  //     },
  //   );
  // }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      agencyTestFileRepository:
        this.agencyTestFileRepository.transactional(entityManager),
      agencyTestRepository:
        this.agencyTestRepository.transactional(entityManager),
    };
  }
}

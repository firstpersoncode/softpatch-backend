import { BadRequestException, Injectable } from '@nestjs/common';
import { AgencyTestEntity } from 'src/entities/agency/agency_test.entity';
import { AgencyTestRepository } from 'src/repositories/agency/agency_test.repository';
import { SessionEntity } from 'src/entities/session.entity';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { UserEntity } from 'src/entities/user.entity';
import { EntityManager, ILike, In } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AgencyTestFileRepository } from 'src/repositories/agency/agency_test-file.repository';
import { CategoryRepository } from 'src/repositories/category.repository';
import { SkillTestDto, TestsFiltersDto } from './agency.dtos';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';
import { CategoryEntity } from 'src/entities/category.entity';
// import NodeSchedule from 'node-schedule';
@Injectable()
export class AgencyTestService {
  constructor(
    private readonly developerRepository: DeveloperRepository,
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
    filters: TestsFiltersDto,
  ): Promise<AgencyTestEntity[]> {
    const filterSort = filters.sort || 'ASC';
    const sorter = {
      direction: filterSort,
      nulls: 'LAST',
    };

    let order: any = {
      created_at: sorter,
    };

    if (filters.sortBy) {
      const sortBys = filters.sortBy.split('.');
      if (sortBys.length > 1) {
        order = sortBys.reduceRight((acc: any, cur: string) => {
          return { [cur]: acc };
        }, sorter);
      } else {
        order = {
          [filters.sortBy]: sorter,
        };
      }
    }

    const entity = session.user.entity;

    let where: any = { agency: { id: entity.id } };
    const wheres = [];

    if (filters.categories) {
      const categories = filters.categories
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      where = { ...where, category: { id: In(categories) } };
    }

    if (filters.search) {
      wheres.push({
        ...where,
        title: ILike(`%${filters.search}%`),
      });

      wheres.push({
        ...where,
        category: { name: ILike(`%${filters.search}%`) },
      });
    }

    if (!wheres.length) wheres.push(where);

    const page = parseInt(filters.page || '0');
    const limit = parseInt(filters.limit || '10');
    const skip = page * limit;

    return this.agencyTestRepository.find({
      where: wheres,
      relations: { category: true },
      order,
      skip,
      take: limit,
    });
  }

  async countTests(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    filters: TestsFiltersDto,
  ): Promise<number> {
    const entity = session.user.entity;

    let where: any = { agency: { id: entity.id } };
    const wheres = [];

    if (filters.categories) {
      const categories = filters.categories
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      where = { ...where, category: { id: In(categories) } };
    }

    if (filters.search) {
      wheres.push({
        ...where,
        title: ILike(`%${filters.search}%`),
      });

      wheres.push({
        ...where,
        category: { name: ILike(`%${filters.search}%`) },
      });
    }

    if (!wheres.length) wheres.push(where);

    return this.agencyTestRepository.count({
      where: wheres,
    });
  }

  async createTest(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    skillTest: SkillTestDto,
  ): Promise<AgencyTestEntity> {
    const user = session.user.entity;

    let category: CategoryEntity;

    if (!skillTest.category)
      throw new BadRequestException('Category is required');

    if (!skillTest.category.id) {
      category = await this.categoryRepository.save({
        name: skillTest.category.name,
      });
    } else {
      category = await this.categoryRepository.findOne({
        where: { id: skillTest.category.id },
      });

      if (!category) throw new BadRequestException('Category is required');
    }

    return this.agencyTestRepository.save({
      title: skillTest.title,
      description: skillTest.description,
      duration_minutes: skillTest.duration_minutes,
      duration_hours: skillTest.duration_hours,
      duration_days: skillTest.duration_days,
      category,
      agency: user,
    });
  }

  async uploadTestFile(testId: number, files: any[]): Promise<void> {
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

    // const uploader = this.uploader.bind(this);

    // const inTenSeconds = new Date(new Date().getTime() + 10 * 1000);
    // NodeSchedule.scheduleJob(inTenSeconds, () => {
    //   uploader(files, test);
    // });
  }

  async getTest(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    id: AgencyTestEntity['id'],
  ): Promise<AgencyTestEntity> {
    const skillTest = await this.agencyTestRepository.findOne({
      where: { id, agency: { id: session.user.entity.id } },
      relations: {
        files: true,
        category: true,
        agency: { profile: true },
        developers: { profile: true, user: true },
      },
      select: {
        id: true,
        title: true,
        description: true,
        duration_minutes: true,
        duration_hours: true,
        duration_days: true,
        created_at: true,
        files: true,
        category: { id: true, name: true },
        agency: { id: true, profile: { id: true, contact_name: true } },
        developers: {
          id: true,
          profile: { id: true, name: true },
          user: { id: true, username: true },
        },
      },
    });

    return skillTest;
  }

  async assignTest(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    stestId: string,
    sdevelopersId: string,
  ): Promise<void> {
    const testId: number = parseInt(stestId);
    const developersId: number[] = sdevelopersId
      .split(',')
      .map((id) => parseInt(id));

    const test = await this.agencyTestRepository.findOne({
      where: { id: testId, agency: { id: session.user.entity.id } },
      relations: {
        files: true,
        category: true,
        agency: { profile: true },
        developers: { profile: true, user: true },
      },
      select: {
        id: true,
        files: true,
        category: { id: true, name: true },
        agency: { id: true, profile: { id: true, contact_name: true } },
        developers: {
          id: true,
          profile: { id: true, name: true },
          user: { id: true, username: true },
        },
      },
    });

    if (!test) throw new BadRequestException('Test is required');
    const selectedDevelopers = await this.developerRepository.find({
      where: { id: In(developersId) },
    });

    if (selectedDevelopers.length) {
      const currentDevelopers = test.developers || [];

      const newDevelopers = selectedDevelopers.filter(
        (d) => !currentDevelopers.find((cd) => cd.id === d.id),
      );

      if (newDevelopers.length) {
        const assignedDevelopers = [...currentDevelopers, ...newDevelopers];
        test.developers = assignedDevelopers;
        await this.agencyTestRepository.save(test);
      }
    }
  }

  async unassignTest(
    session: SessionEntity & {
      user: UserEntity<AgencyEntity>;
    },
    stestId: string,
    sdeveloperId: string,
  ): Promise<void> {
    const testId: number = parseInt(stestId);
    const developerId: number = parseInt(sdeveloperId);

    const test = await this.agencyTestRepository.findOne({
      where: { id: testId, agency: { id: session.user.entity.id } },
      relations: {
        files: true,
        category: true,
        agency: { profile: true },
        developers: { profile: true, user: true },
      },
      select: {
        id: true,
        files: true,
        category: { id: true, name: true },
        agency: { id: true, profile: { id: true, contact_name: true } },
        developers: {
          id: true,
          profile: { id: true, name: true },
          user: { id: true, username: true },
        },
      },
    });

    if (!test) throw new BadRequestException('Test is required');
    const selectedDeveloper = await this.developerRepository.findOne({
      where: { id: developerId },
    });

    if (!selectedDeveloper)
      throw new BadRequestException('Developer is required');

    const currentDevelopers = test.developers || [];
    const assignedDevelopers = currentDevelopers.filter(
      (d) => d.id !== selectedDeveloper.id,
    );
    test.developers = assignedDevelopers;
    await this.agencyTestRepository.save(test);
  }

  async getCategories(): Promise<CategoryEntity[]> {
    return this.categoryRepository.find({});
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

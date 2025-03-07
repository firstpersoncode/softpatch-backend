import { Injectable } from '@nestjs/common';
import { AgencyTestEntity } from 'src/entities/agency/agency_test.entity';
import { AgencyTestRepository } from 'src/repositories/agency/agency_test.repository';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { EntityManager, ILike, In } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { CategoryRepository } from 'src/repositories/category.repository';
import { TestsFiltersDto } from './developer.dtos';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';
import { CategoryEntity } from 'src/entities/category.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
// import NodeSchedule from 'node-schedule';
@Injectable()
export class DeveloperTestService {
  constructor(
    private readonly developerRepository: DeveloperRepository,
    private readonly agencyTestRepository: AgencyTestRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly entityTransactionService: EntityTransactionService,
  ) {}

  async getTests(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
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

    let where: any = { developers: { id: entity.id } };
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
      user: UserEntity<DeveloperEntity>;
    },
    filters: TestsFiltersDto,
  ): Promise<number> {
    const entity = session.user.entity;

    let where: any = { developers: { id: entity.id } };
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

  async getTest(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
    id: AgencyTestEntity['id'],
  ): Promise<AgencyTestEntity> {
    const skillTest = await this.agencyTestRepository.findOne({
      where: { id, developers: { id: session.user.entity.id } },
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

  async getCategories(): Promise<CategoryEntity[]> {
    return this.categoryRepository.find({});
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      agencyTestRepository:
        this.agencyTestRepository.transactional(entityManager),
    };
  }
}

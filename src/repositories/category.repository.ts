import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { CategoryEntity } from 'src/entities/category.entity';
import { TransactionalRepository } from './transactional.repository';

@Injectable()
export class CategoryRepository extends TransactionalRepository<
  CategoryEntity,
  CategoryRepository
> {
  constructor(
    @InjectRepository(CategoryEntity)
    repository: Repository<CategoryEntity>,
  ) {
    super(CategoryEntity, repository);
  }

  transactional(entityManager: EntityManager): CategoryRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new CategoryRepository(repository),
    );
  }
}

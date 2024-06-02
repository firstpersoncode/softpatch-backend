import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from '../transactional.repository';
import { DeveloperProjectEntity } from 'src/entities/developer/developer_project.entity';

@Injectable()
export class DeveloperProjectRepository extends TransactionalRepository<
  DeveloperProjectEntity,
  DeveloperProjectRepository
> {
  constructor(
    @InjectRepository(DeveloperProjectEntity)
    repository: Repository<DeveloperProjectEntity>,
  ) {
    super(DeveloperProjectEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperProjectRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperProjectRepository(repository),
    );
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { TransactionalRepository } from './transactional.repository';

@Injectable()
export class FrameworkRepository extends TransactionalRepository<
  FrameworkEntity,
  FrameworkRepository
> {
  constructor(
    @InjectRepository(FrameworkEntity)
    repository: Repository<FrameworkEntity>,
  ) {
    super(FrameworkEntity, repository);
  }

  transactional(entityManager: EntityManager): FrameworkRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new FrameworkRepository(repository),
    );
  }
}

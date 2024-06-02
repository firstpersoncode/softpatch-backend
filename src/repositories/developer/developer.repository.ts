import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from '../transactional.repository';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';

@Injectable()
export class DeveloperRepository extends TransactionalRepository<
  DeveloperEntity,
  DeveloperRepository
> {
  constructor(
    @InjectRepository(DeveloperEntity)
    repository: Repository<DeveloperEntity>,
  ) {
    super(DeveloperEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperRepository(repository),
    );
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from '../transactional.repository';
import { DeveloperProfileEntity } from 'src/entities/developer/developer_profile.entity';

@Injectable()
export class DeveloperProfileRepository extends TransactionalRepository<
  DeveloperProfileEntity,
  DeveloperProfileRepository
> {
  constructor(
    @InjectRepository(DeveloperProfileEntity)
    repository: Repository<DeveloperProfileEntity>,
  ) {
    super(DeveloperProfileEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperProfileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperProfileRepository(repository),
    );
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from '../transactional.repository';
import { DeveloperEducationEntity } from 'src/entities/developer/developer_education.entity';

@Injectable()
export class DeveloperEducationRepository extends TransactionalRepository<
  DeveloperEducationEntity,
  DeveloperEducationRepository
> {
  constructor(
    @InjectRepository(DeveloperEducationEntity)
    repository: Repository<DeveloperEducationEntity>,
  ) {
    super(DeveloperEducationEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperEducationRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperEducationRepository(repository),
    );
  }
}

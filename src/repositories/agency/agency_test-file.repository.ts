import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from '../transactional.repository';
import { AgencyTestFileEntity } from 'src/entities/agency/agency_test-file.entity';

@Injectable()
export class AgencyTestFileRepository extends TransactionalRepository<
  AgencyTestFileEntity,
  AgencyTestFileRepository
> {
  constructor(
    @InjectRepository(AgencyTestFileEntity)
    repository: Repository<AgencyTestFileEntity>,
  ) {
    super(AgencyTestFileEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyTestFileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyTestFileRepository(repository),
    );
  }
}

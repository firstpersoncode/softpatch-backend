import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from '../transactional.repository';
import { AgencyTestEntity } from 'src/entities/agency/agency_test.entity';

@Injectable()
export class AgencyTestRepository extends TransactionalRepository<
  AgencyTestEntity,
  AgencyTestRepository
> {
  constructor(
    @InjectRepository(AgencyTestEntity)
    repository: Repository<AgencyTestEntity>,
  ) {
    super(AgencyTestEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyTestRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyTestRepository(repository),
    );
  }
}

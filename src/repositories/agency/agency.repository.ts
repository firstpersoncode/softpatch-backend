import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { TransactionalRepository } from '../transactional.repository';

@Injectable()
export class AgencyRepository extends TransactionalRepository<
  AgencyEntity,
  AgencyRepository
> {
  constructor(
    @InjectRepository(AgencyEntity)
    repository: Repository<AgencyEntity>,
  ) {
    super(AgencyEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyRepository(repository),
    );
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from '../transactional.repository';
import { AgencyProfileEntity } from 'src/entities/agency/agency_profile.entity';

@Injectable()
export class AgencyProfileRepository extends TransactionalRepository<
  AgencyProfileEntity,
  AgencyProfileRepository
> {
  constructor(
    @InjectRepository(AgencyProfileEntity)
    repository: Repository<AgencyProfileEntity>,
  ) {
    super(AgencyProfileEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyProfileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyProfileRepository(repository),
    );
  }
}

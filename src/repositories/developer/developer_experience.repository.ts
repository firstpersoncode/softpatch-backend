import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from '../transactional.repository';
import { DeveloperExperienceEntity } from 'src/entities/developer/developer_experience.entity';

@Injectable()
export class DeveloperExperienceRepository extends TransactionalRepository<
  DeveloperExperienceEntity,
  DeveloperExperienceRepository
> {
  constructor(
    @InjectRepository(DeveloperExperienceEntity)
    repository: Repository<DeveloperExperienceEntity>,
  ) {
    super(DeveloperExperienceEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperExperienceRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperExperienceRepository(repository),
    );
  }
}

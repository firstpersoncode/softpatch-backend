import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from '../transactional.repository';
import { DeveloperCertificationEntity } from 'src/entities/developer/developer_certification.entity';

@Injectable()
export class DeveloperCertificationRepository extends TransactionalRepository<
  DeveloperCertificationEntity,
  DeveloperCertificationRepository
> {
  constructor(
    @InjectRepository(DeveloperCertificationEntity)
    repository: Repository<DeveloperCertificationEntity>,
  ) {
    super(DeveloperCertificationEntity, repository);
  }

  transactional(
    entityManager: EntityManager,
  ): DeveloperCertificationRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperCertificationRepository(repository),
    );
  }
}

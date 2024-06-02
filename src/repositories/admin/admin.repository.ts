import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import { TransactionalRepository } from '../transactional.repository';

@Injectable()
export class AdminRepository extends TransactionalRepository<
  AdminEntity,
  AdminRepository
> {
  constructor(
    @InjectRepository(AdminEntity)
    repository: Repository<AdminEntity>,
  ) {
    super(AdminEntity, repository);
  }

  transactional(entityManager: EntityManager): AdminRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AdminRepository(repository),
    );
  }
}

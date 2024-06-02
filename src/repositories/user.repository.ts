import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { UserEntity } from 'src/entities/user.entity';
import { TransactionalRepository } from './transactional.repository';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';

@Injectable()
export class UserRepository extends TransactionalRepository<
  UserEntity<AdminEntity | AgencyEntity | DeveloperEntity>,
  UserRepository
> {
  constructor(
    @InjectRepository(UserEntity)
    repository: Repository<
      UserEntity<AdminEntity | AgencyEntity | DeveloperEntity>
    >,
  ) {
    super(UserEntity, repository);
  }

  transactional(entityManager: EntityManager): UserRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new UserRepository(repository),
    );
  }
}

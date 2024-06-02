import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from './transactional.repository';
import { AuthEntity } from 'src/entities/auth.entity';

@Injectable()
export class AuthRepository extends TransactionalRepository<
  AuthEntity,
  AuthRepository
> {
  constructor(
    @InjectRepository(AuthEntity)
    repository: Repository<AuthEntity>,
  ) {
    super(AuthEntity, repository);
  }

  transactional(entityManager: EntityManager): AuthRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AuthRepository(repository),
    );
  }
}

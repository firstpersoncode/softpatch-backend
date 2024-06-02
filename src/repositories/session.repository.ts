import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from './transactional.repository';
import { SessionEntity } from 'src/entities/session.entity';

@Injectable()
export class SessionRepository extends TransactionalRepository<
  SessionEntity,
  SessionRepository
> {
  constructor(
    @InjectRepository(SessionEntity)
    repository: Repository<SessionEntity>,
  ) {
    super(SessionEntity, repository);
  }

  transactional(entityManager: EntityManager): SessionRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new SessionRepository(repository),
    );
  }
}

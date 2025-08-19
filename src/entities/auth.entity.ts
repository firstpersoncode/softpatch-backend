import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { SessionEntity } from './session.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'auths' })
export class AuthEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  code: string;

  @Column()
  state: string;

  @Column({ nullable: true })
  provider: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  requested_at: Date;

  @OneToOne(() => SessionEntity, (session) => session.auth, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  session: SessionEntity;
}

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

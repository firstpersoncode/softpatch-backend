import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  CreateDateColumn,
  Repository,
  EntityManager,
} from 'typeorm';
import { FrameworkEntity } from '../framework.entity';
import { ClientJobEntity } from './client_job.entity';
import { Injectable } from '@nestjs/common';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { InjectRepository } from '@nestjs/typeorm';

@Entity({ name: 'client_job_stacks' })
export class ClientJobStackEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: true })
  required: boolean;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => FrameworkEntity, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  framework: FrameworkEntity;

  @ManyToOne(() => ClientJobEntity, (job) => job.stacks, {
    onDelete: 'CASCADE',
  })
  job: ClientJobEntity;
}

@Injectable()
export class ClientJobStackRepository extends TransactionalRepository<
  ClientJobStackEntity,
  ClientJobStackRepository
> {
  constructor(
    @InjectRepository(ClientJobStackEntity)
    repository: Repository<ClientJobStackEntity>,
  ) {
    super(ClientJobStackEntity, repository);
  }

  transactional(entityManager: EntityManager): ClientJobStackRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new ClientJobStackRepository(repository),
    );
  }
}

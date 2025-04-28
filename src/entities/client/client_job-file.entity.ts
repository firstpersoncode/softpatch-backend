import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { ClientJobEntity } from './client_job.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'client_job_files' })
export class ClientJobFileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  location: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => ClientJobEntity, (job) => job.files, {
    onDelete: 'CASCADE',
  })
  job: ClientJobEntity;
}

@Injectable()
export class ClientJobFileRepository extends TransactionalRepository<
  ClientJobFileEntity,
  ClientJobFileRepository
> {
  constructor(
    @InjectRepository(ClientJobFileEntity)
    repository: Repository<ClientJobFileEntity>,
  ) {
    super(ClientJobFileEntity, repository);
  }

  transactional(entityManager: EntityManager): ClientJobFileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new ClientJobFileRepository(repository),
    );
  }
}

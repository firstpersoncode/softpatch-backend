import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  CreateDateColumn,
  OneToMany,
  ManyToMany,
  Repository,
  EntityManager,
  JoinTable,
} from 'typeorm';
import { ClientEntity } from './client.entity';
import { ClientJobStackEntity } from './client_job-stack.entity';
import { ClientJobFileEntity } from './client_job-file.entity';
import { AgencyTestEntity } from '../agency/agency_test.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Injectable } from '@nestjs/common';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'client_jobs' })
export class ClientJobEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  description: string;

  @Column({ nullable: true })
  salary_min: string;

  @Column({ nullable: true })
  salary_max: string;

  @Column()
  years_of_experience: number;

  @Column()
  location: string;

  @Column()
  timezone: string;

  @Column()
  work_setup: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => ClientEntity, (client) => client.jobs, {
    onDelete: 'CASCADE',
  })
  client: ClientEntity;

  @OneToMany(() => ClientJobStackEntity, (stack) => stack.job)
  stacks: ClientJobStackEntity[];

  @OneToMany(() => ClientJobFileEntity, (file) => file.job)
  files: ClientJobFileEntity[];

  @ManyToMany(
    () => AgencyTestEntity,
    (agency_tests) => agency_tests.client_jobs,
  )
  @JoinTable()
  agency_tests: AgencyTestEntity[];
}

@Injectable()
export class ClientJobRepository extends TransactionalRepository<
  ClientJobEntity,
  ClientJobRepository
> {
  constructor(
    @InjectRepository(ClientJobEntity)
    repository: Repository<ClientJobEntity>,
  ) {
    super(ClientJobEntity, repository);
  }

  transactional(entityManager: EntityManager): ClientJobRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new ClientJobRepository(repository),
    );
  }
}

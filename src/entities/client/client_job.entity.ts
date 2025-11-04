import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  CreateDateColumn,
  OneToMany,
  Repository,
  EntityManager,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { ClientEntity } from './client.entity';
import { ClientJobFileEntity } from './client_job-file.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Injectable } from '@nestjs/common';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { FrameworkEntity } from '../framework.entity';
import { DeveloperEmploymentEntity } from '../developer/developer_employment.entity';

@Entity({ name: 'client_jobs' })
export class ClientJobEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column({ nullable: false, unique: true })
  slug: string;

  @Column()
  description: string;

  @Column()
  salary_min: number;

  @Column({ nullable: true })
  salary_max: number;

  @Column()
  years_of_experience: number;

  @Column()
  location: string;

  @Column()
  timezone: string;

  @Column()
  work_setup: string;

  @Column()
  job_arrangement: string;

  @Column()
  salary_currency: string;

  @Column()
  salary_frequency: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @ManyToOne(() => ClientEntity, (client) => client.jobs, {
    onDelete: 'CASCADE',
  })
  client: ClientEntity;

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  frameworks: FrameworkEntity[];

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  custom_frameworks: { name: string }[];

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  optional_frameworks: FrameworkEntity[];

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  optional_custom_frameworks: { name: string }[];

  @OneToMany(() => ClientJobFileEntity, (file) => file.job)
  files: ClientJobFileEntity[];

  @OneToMany(() => DeveloperEmploymentEntity, (employment) => employment.job)
  employments: DeveloperEmploymentEntity[];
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

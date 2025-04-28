import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  OneToMany,
  JoinTable,
  ManyToMany,
} from 'typeorm';
import { AgencyEntity } from './agency.entity';
import { CategoryEntity } from '../category.entity';
import { AgencyTestFileEntity } from './agency_test-file.entity';
import { DeveloperEntity } from '../developer/developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { ClientJobEntity } from '../client/client_job.entity';

@Entity({ name: 'agency_tests' })
export class AgencyTestEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  link?: string;

  @Column({ nullable: true })
  duration_minutes?: number;

  @Column({ nullable: true })
  duration_hours?: number;

  @Column({ nullable: true })
  duration_days?: number;

  @Column({ nullable: true })
  passing_score?: string;

  @Column({ default: 'active' })
  status: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => CategoryEntity)
  category: CategoryEntity;

  @ManyToOne(() => AgencyEntity, (agency) => agency.tests, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;

  @OneToMany(() => AgencyTestFileEntity, (file) => file.test)
  files: AgencyTestFileEntity[];

  @ManyToMany(() => DeveloperEntity, (developer) => developer.agency_tests, {
    cascade: true,
  })
  @JoinTable()
  developers: DeveloperEntity[];

  @ManyToMany(() => ClientJobEntity, (client_job) => client_job.agency_tests, {
    cascade: true,
  })
  client_jobs: ClientJobEntity[];
}

@Injectable()
export class AgencyTestRepository extends TransactionalRepository<
  AgencyTestEntity,
  AgencyTestRepository
> {
  constructor(
    @InjectRepository(AgencyTestEntity)
    repository: Repository<AgencyTestEntity>,
  ) {
    super(AgencyTestEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyTestRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyTestRepository(repository),
    );
  }
}

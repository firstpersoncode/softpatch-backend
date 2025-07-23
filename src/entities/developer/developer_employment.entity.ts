import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { ClientJobEntity } from '../client/client_job.entity';

@Entity({ name: 'developer_employments' })
export class DeveloperEmploymentEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  status: string;

  @Column({ nullable: true })
  work_setup: string;

  @Column({ nullable: true })
  job_arrangement: string;

  @Column({ nullable: true })
  location: string;

  @Column({ nullable: true })
  timezone: string;

  @Column({ type: 'timestamp with time zone', nullable: true })
  start_work_date: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  end_work_date: Date;

  @Column({ nullable: true })
  start_work_hours: string;

  @Column({ nullable: true })
  end_work_hours: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => DeveloperEntity, (developer) => developer.employments, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;

  @OneToOne(() => ClientJobEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  job: ClientJobEntity;
}

@Injectable()
export class DeveloperEmploymentRepository extends TransactionalRepository<
  DeveloperEmploymentEntity,
  DeveloperEmploymentRepository
> {
  constructor(
    @InjectRepository(DeveloperEmploymentEntity)
    repository: Repository<DeveloperEmploymentEntity>,
  ) {
    super(DeveloperEmploymentEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperEmploymentRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperEmploymentRepository(repository),
    );
  }
}

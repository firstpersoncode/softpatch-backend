import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  CreateDateColumn,
  EntityManager,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { PipelineCandidateEntity } from './pipeline_candidate.entity';
import { UserEntity } from '../user.entity';
import { AgencyEntity } from '../agency/agency.entity';
import { ClientEntity } from '../client/client.entity';
import { DeveloperEntity } from '../developer/developer.entity';
@Entity({ name: 'pipeline_candidate_statuses' })
export class PipelineCandidateStatusEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  owner: UserEntity<AgencyEntity>;

  @ManyToOne(() => ClientEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  client: ClientEntity;

  @ManyToOne(() => AgencyEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  agency: AgencyEntity;

  @ManyToOne(() => DeveloperEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  developer: DeveloperEntity;

  @Column({ default: 'candidate' })
  status:
    | 'candidate'
    | 'reached_out' // send email or PM
    | 'screening_scheduled'
    | 'test_scheduled'
    | 'shortlisted'
    | 'interview_scheduled'
    | 'hired'
    | 'rejected';

  @ManyToOne(() => PipelineCandidateEntity, {
    onDelete: 'CASCADE',
  })
  candidate: PipelineCandidateEntity;

  @Column({ nullable: true })
  message: string;

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'{}'",
    nullable: false,
  })
  feedback: {
    type:
      | 'job-unread'
      | 'job-read'
      | 'screening-schedule'
      | 'screening-schedule-slot'
      | 'test-schedule'
      | 'test-schedule-slot'
      | 'test-schedule-slot-submitted'
      | 'interview-schedule'
      | 'interview-schedule-slot';
    data: any;
  };

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;
}

@Injectable()
export class PipelineCandidateStatusRepository extends TransactionalRepository<
  PipelineCandidateStatusEntity,
  PipelineCandidateStatusRepository
> {
  constructor(
    @InjectRepository(PipelineCandidateStatusEntity)
    repository: Repository<PipelineCandidateStatusEntity>,
  ) {
    super(PipelineCandidateStatusEntity, repository);
  }

  transactional(
    entityManager: EntityManager,
  ): PipelineCandidateStatusRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new PipelineCandidateStatusRepository(repository),
    );
  }
}

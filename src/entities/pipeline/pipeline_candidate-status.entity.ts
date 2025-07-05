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

@Entity({ name: 'pipeline_candidate_statuses' })
export class PipelineCandidateStatusEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => UserEntity, {
    onDelete: 'SET NULL',
  })
  owner: UserEntity<AgencyEntity>;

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
      | 'screening-schedule'
      | 'screening-msisdn-candidate'
      | 'screening-feedback-agency'
      | 'screening-feedback-candidate'
      | 'test-schedule'
      | 'test-feedback-agency'
      | 'test-feedback-candidate'
      | 'interview-schedule'
      | 'interview-feedback-client'
      | 'interview-feedback-candidate';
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

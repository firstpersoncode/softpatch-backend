import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { AssessmentEntity } from '../assessment/assessment.entity';
import { OpeningCandidateScheduleEntity } from './opening_candidate_schedule.entity';

@Entity({ name: 'opening_candidate_assessments' })
export class OpeningCandidateAssessmentEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => AssessmentEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn()
  assessment: AssessmentEntity;

  @OneToOne(
    () => OpeningCandidateScheduleEntity,
    (schedule) => schedule.assessment,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn()
  schedule: OpeningCandidateScheduleEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;
}

@Injectable()
export class OpeningCandidateAssessmentRepository extends TransactionalRepository<
  OpeningCandidateAssessmentEntity,
  OpeningCandidateAssessmentRepository
> {
  constructor(
    @InjectRepository(OpeningCandidateAssessmentEntity)
    repository: Repository<OpeningCandidateAssessmentEntity>,
  ) {
    super(OpeningCandidateAssessmentEntity, repository);
  }

  transactional(
    entityManager: EntityManager,
  ): OpeningCandidateAssessmentRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OpeningCandidateAssessmentRepository(repository),
    );
  }
}

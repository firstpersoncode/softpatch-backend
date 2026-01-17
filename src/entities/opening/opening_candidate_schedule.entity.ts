import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Column,
  UpdateDateColumn,
  OneToOne,
  Index,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { OpeningCandidateEntity } from './opening_candidate.entity';
import { OpeningCandidateAssessmentEntity } from './opening_candidate_assessment.entity';
import { UserEntity } from '../user.entity';

@Entity({ name: 'opening_candidate_schedules' })
@Index(['candidate']) // For WHERE candidateId = X
@Index(['start_date', 'end_date']) // For date range queries
@Index(['status']) // For WHERE status IN ('pending', 'confirmed')
@Index(['created_at']) // For latest schedule subqueries
export class OpeningCandidateScheduleEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  type: string;

  @Column({ default: 'pending' })
  status: string;

  @Column({ type: 'timestamp with time zone', nullable: true })
  start_date: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  end_date: Date;

  @ManyToOne(() => OpeningCandidateEntity, (candidate) => candidate.schedules, {
    onDelete: 'CASCADE',
  })
  candidate: OpeningCandidateEntity;

  @ManyToOne(() => UserEntity, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  owner: UserEntity;

  @OneToOne(
    () => OpeningCandidateAssessmentEntity,
    (assessment) => assessment.schedule,
    { nullable: true },
  )
  assessment: OpeningCandidateAssessmentEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @Column({ nullable: true })
  googleCalendarEventId: string;

  @Column({ nullable: true })
  googleConferenceLink: string;
}

@Injectable()
export class OpeningCandidateScheduleRepository extends TransactionalRepository<
  OpeningCandidateScheduleEntity,
  OpeningCandidateScheduleRepository
> {
  constructor(
    @InjectRepository(OpeningCandidateScheduleEntity)
    repository: Repository<OpeningCandidateScheduleEntity>,
  ) {
    super(OpeningCandidateScheduleEntity, repository);
  }

  transactional(
    entityManager: EntityManager,
  ): OpeningCandidateScheduleRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OpeningCandidateScheduleRepository(repository),
    );
  }
}

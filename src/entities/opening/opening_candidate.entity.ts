import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Column,
  OneToMany,
  UpdateDateColumn,
  ManyToMany,
  JoinTable,
  Index,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { TalentEntity } from '../talent/talent.entity';
import { OpeningPipelineEntity } from './opening_pipeline.entity';
import { OpeningCandidateNoteEntity } from './opening_candidate_note.entity';
import { OpeningCandidateScheduleEntity } from './opening_candidate_schedule.entity';
import { AgencyLabelEntity } from '../agency/agency_label.entity';

@Entity({ name: 'opening_candidates' })
@Index(['pipeline']) // For WHERE pipelineId = X queries
export class OpeningCandidateEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 'candidate' })
  status: string;

  @Column({ default: false })
  self_apply: boolean;

  @ManyToOne(() => TalentEntity, { onDelete: 'CASCADE' })
  talent: TalentEntity;

  @ManyToOne(() => OpeningPipelineEntity, (pipeline) => pipeline.candidates, {
    onDelete: 'CASCADE',
  })
  pipeline: OpeningPipelineEntity;

  @OneToMany(() => OpeningCandidateNoteEntity, (note) => note.candidate)
  notes: OpeningCandidateNoteEntity[];

  @OneToMany(
    () => OpeningCandidateScheduleEntity,
    (schedule) => schedule.candidate,
  )
  schedules: OpeningCandidateScheduleEntity[];

  @ManyToMany(() => AgencyLabelEntity)
  @JoinTable()
  labels: AgencyLabelEntity[];

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;
}

@Injectable()
export class OpeningCandidateRepository extends TransactionalRepository<
  OpeningCandidateEntity,
  OpeningCandidateRepository
> {
  constructor(
    @InjectRepository(OpeningCandidateEntity)
    repository: Repository<OpeningCandidateEntity>,
  ) {
    super(OpeningCandidateEntity, repository);
  }

  transactional(entityManager: EntityManager): OpeningCandidateRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OpeningCandidateRepository(repository),
    );
  }
}

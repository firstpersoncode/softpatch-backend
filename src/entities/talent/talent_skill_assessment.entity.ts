import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { AssessmentEntity } from 'src/entities/assessment/assessment.entity';
import { TalentSkillEntity } from './talent_skill.entity';

export interface TalentSkillAssessmentLog {
  type: string;
  title: string;
  message: string;
  created_at: Date;
}

@Entity({ name: 'talent_skill_assessments' })
export class TalentSkillAssessmentEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  status: string;

  @Column({ default: 0 })
  score: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => AssessmentEntity, {
    onDelete: 'CASCADE',
  })
  assessment: AssessmentEntity;

  @ManyToOne(() => TalentSkillEntity, (skill) => skill.assessments, {
    onDelete: 'CASCADE',
  })
  skill: TalentSkillEntity;

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  logs: TalentSkillAssessmentLog[];
}

@Injectable()
export class TalentSkillAssessmentRepository extends TransactionalRepository<
  TalentSkillAssessmentEntity,
  TalentSkillAssessmentRepository
> {
  constructor(
    @InjectRepository(TalentSkillAssessmentEntity)
    repository: Repository<TalentSkillAssessmentEntity>,
  ) {
    super(TalentSkillAssessmentEntity, repository);
  }

  transactional(entityManager: EntityManager): TalentSkillAssessmentRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new TalentSkillAssessmentRepository(repository),
    );
  }
}

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToMany,
  JoinTable,
  OneToMany,
  Index,
} from 'typeorm';
import { TalentEntity } from './talent.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { FrameworkEntity } from '../framework.entity';
import { TalentSkillAssessmentEntity } from './talent_skill_assessment.entity';

@Entity({ name: 'talent_skills' })
@Index(['talent'])
export class TalentSkillEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 0 })
  self_score: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  verified_at: Date;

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

  @ManyToOne(() => TalentEntity, (talent) => talent.skills, {
    onDelete: 'CASCADE',
  })
  talent: TalentEntity;

  @OneToMany(
    () => TalentSkillAssessmentEntity,
    (assessment) => assessment.skill,
  )
  assessments: TalentSkillAssessmentEntity[];
}

@Injectable()
export class TalentSkillRepository extends TransactionalRepository<
  TalentSkillEntity,
  TalentSkillRepository
> {
  constructor(
    @InjectRepository(TalentSkillEntity)
    repository: Repository<TalentSkillEntity>,
  ) {
    super(TalentSkillEntity, repository);
  }

  transactional(entityManager: EntityManager): TalentSkillRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new TalentSkillRepository(repository),
    );
  }
}

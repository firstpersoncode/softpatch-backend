import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { SkillTestTaskEntity } from './skill-test_task.entity';

@Entity({ name: 'skill_test_task_questions' })
export class SkillTestTaskQuestionEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 0 })
  index: number;

  @Column()
  type: string;

  @Column()
  description: string;

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  options: { oid: number; case: string; value?: any; selected?: boolean }[];

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(
    () => SkillTestTaskEntity,
    (skill_test_task) => skill_test_task.questions,
    {
      onDelete: 'CASCADE',
    },
  )
  skill_test_task: SkillTestTaskEntity;
}

@Injectable()
export class SkillTestTaskQuestionRepository extends TransactionalRepository<
  SkillTestTaskQuestionEntity,
  SkillTestTaskQuestionRepository
> {
  constructor(
    @InjectRepository(SkillTestTaskQuestionEntity)
    repository: Repository<SkillTestTaskQuestionEntity>,
  ) {
    super(SkillTestTaskQuestionEntity, repository);
  }

  transactional(entityManager: EntityManager): SkillTestTaskQuestionRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new SkillTestTaskQuestionRepository(repository),
    );
  }
}

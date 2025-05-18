import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  OneToMany,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { SkillTestTaskFileEntity } from './skill-test_task-file.entity';
import { SkillTestEntity } from './skill-test.entity';
import { SkillTestTaskQuestionEntity } from './skill-test_task-question.entity';

@Entity({ name: 'skill_test_tasks' })
export class SkillTestTaskEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 0 })
  index: number;

  @Column()
  name: string;

  @Column()
  description: string;

  @Column({ nullable: true })
  points: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ nullable: true })
  updated_at: Date;

  @OneToMany(() => SkillTestTaskFileEntity, (file) => file.skill_test_task)
  files: SkillTestTaskFileEntity[];

  @ManyToOne(() => SkillTestEntity, (skill_test) => skill_test.tasks, {
    onDelete: 'CASCADE',
  })
  skill_test: SkillTestEntity;

  @OneToMany(
    () => SkillTestTaskQuestionEntity,
    (question) => question.skill_test_task,
  )
  questions: SkillTestTaskQuestionEntity[];
}

@Injectable()
export class SkillTestTaskRepository extends TransactionalRepository<
  SkillTestTaskEntity,
  SkillTestTaskRepository
> {
  constructor(
    @InjectRepository(SkillTestTaskEntity)
    repository: Repository<SkillTestTaskEntity>,
  ) {
    super(SkillTestTaskEntity, repository);
  }

  transactional(entityManager: EntityManager): SkillTestTaskRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new SkillTestTaskRepository(repository),
    );
  }
}

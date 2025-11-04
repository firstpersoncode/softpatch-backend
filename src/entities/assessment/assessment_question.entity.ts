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
import { AssessmentTaskEntity } from './assessment_task.entity';

@Entity({ name: 'assessment_questions' })
export class AssessmentQuestionEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 0 })
  index: number;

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
    () => AssessmentTaskEntity,
    (assessment_task) => assessment_task.questions,
    {
      onDelete: 'CASCADE',
    },
  )
  task: AssessmentTaskEntity;
}

@Injectable()
export class AssessmentQuestionRepository extends TransactionalRepository<
  AssessmentQuestionEntity,
  AssessmentQuestionRepository
> {
  constructor(
    @InjectRepository(AssessmentQuestionEntity)
    repository: Repository<AssessmentQuestionEntity>,
  ) {
    super(AssessmentQuestionEntity, repository);
  }

  transactional(entityManager: EntityManager): AssessmentQuestionRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AssessmentQuestionRepository(repository),
    );
  }
}

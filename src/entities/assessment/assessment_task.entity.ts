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
import { AssessmentEntity } from './assessment.entity';
import { AssessmentQuestionEntity } from './assessment_question.entity';

@Entity({ name: 'assessment_tasks' })
export class AssessmentTaskEntity {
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

  @ManyToOne(() => AssessmentEntity, (assessment) => assessment.tasks, {
    onDelete: 'CASCADE',
  })
  assessment: AssessmentEntity;

  @OneToMany(() => AssessmentQuestionEntity, (question) => question.task)
  questions: AssessmentQuestionEntity[];
}

@Injectable()
export class AssessmentTaskRepository extends TransactionalRepository<
  AssessmentTaskEntity,
  AssessmentTaskRepository
> {
  constructor(
    @InjectRepository(AssessmentTaskEntity)
    repository: Repository<AssessmentTaskEntity>,
  ) {
    super(AssessmentTaskEntity, repository);
  }

  transactional(entityManager: EntityManager): AssessmentTaskRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AssessmentTaskRepository(repository),
    );
  }
}

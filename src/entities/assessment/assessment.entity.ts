import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  ManyToMany,
  OneToMany,
  JoinTable,
  ManyToOne,
} from 'typeorm';
import { FrameworkEntity } from '../framework.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { AssessmentTaskEntity } from './assessment_task.entity';
import { AssessmentLabelEntity } from './assessment_label.entity';
import { AssessmentFileEntity } from './assessment_file.entity';
import { RecruiterEntity } from '../recruiter/recruiter.entity';

@Entity({ name: 'assessments' })
export class AssessmentEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 'default' })
  type: string;

  @Column()
  title: string;

  @Column()
  description: string;

  @Column({ default: 'Intermediate' })
  level: string;

  @Column({ nullable: true })
  min_score?: number;

  @Column({ nullable: true })
  duration?: number; // in minutes

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ nullable: true })
  updated_at: Date;

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  frameworks: FrameworkEntity[];

  @OneToMany(() => AssessmentTaskEntity, (task) => task.assessment)
  tasks: AssessmentTaskEntity[];

  @OneToMany(() => AssessmentFileEntity, (file) => file.assessment)
  files: AssessmentFileEntity[];

  @ManyToMany(() => AssessmentLabelEntity, (label) => label.assessments)
  @JoinTable()
  labels: AssessmentLabelEntity[];

  @ManyToOne(() => RecruiterEntity, { nullable: true, onDelete: 'CASCADE' })
  recruiter: RecruiterEntity;
}

@Injectable()
export class AssessmentRepository extends TransactionalRepository<
  AssessmentEntity,
  AssessmentRepository
> {
  constructor(
    @InjectRepository(AssessmentEntity)
    repository: Repository<AssessmentEntity>,
  ) {
    super(AssessmentEntity, repository);
  }

  transactional(entityManager: EntityManager): AssessmentRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AssessmentRepository(repository),
    );
  }
}

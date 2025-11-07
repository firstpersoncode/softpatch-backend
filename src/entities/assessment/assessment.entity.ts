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
import { CompanyEntity } from '../company/company.entity';

@Entity({ name: 'assessments' })
export class AssessmentEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: false })
  published: boolean;

  @Column()
  title: string;

  @Column()
  description: string;

  @Column({ default: 'Intermediate' })
  level: string;

  @Column({ nullable: true })
  min_score?: number;

  @Column({ nullable: true })
  duration_minutes?: number;

  @Column({ nullable: true })
  duration_hours?: number;

  @Column({ nullable: true })
  duration_days?: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ nullable: true })
  updated_at: Date;

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  frameworks: FrameworkEntity[];

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  tags: FrameworkEntity[];

  @OneToMany(() => AssessmentTaskEntity, (task) => task.assessment)
  tasks: AssessmentTaskEntity[];

  @ManyToOne(() => CompanyEntity, { nullable: true, onDelete: 'CASCADE' })
  company: CompanyEntity;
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

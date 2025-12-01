import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToMany,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { AssessmentEntity } from './assessment.entity';
import { RecruiterEntity } from '../recruiter/recruiter.entity';

@Entity({ name: 'assessment_labels' })
export class AssessmentLabelEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToMany(() => AssessmentEntity, (assessment) => assessment.labels)
  assessments: AssessmentEntity[];

  @ManyToOne(() => RecruiterEntity, { onDelete: 'CASCADE' })
  recruiter: RecruiterEntity;
}

@Injectable()
export class AssessmentLabelRepository extends TransactionalRepository<
  AssessmentLabelEntity,
  AssessmentLabelRepository
> {
  constructor(
    @InjectRepository(AssessmentLabelEntity)
    repository: Repository<AssessmentLabelEntity>,
  ) {
    super(AssessmentLabelEntity, repository);
  }

  transactional(entityManager: EntityManager): AssessmentLabelRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AssessmentLabelRepository(repository),
    );
  }
}

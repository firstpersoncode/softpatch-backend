import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Column,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { AssessmentEntity } from './assessment.entity';

@Entity({ name: 'assessment_files' })
export class AssessmentFileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  location: string;

  @ManyToOne(() => AssessmentEntity, { onDelete: 'CASCADE' })
  assessment: AssessmentEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;
}

@Injectable()
export class AssessmentFileRepository extends TransactionalRepository<
  AssessmentFileEntity,
  AssessmentFileRepository
> {
  constructor(
    @InjectRepository(AssessmentFileEntity)
    repository: Repository<AssessmentFileEntity>,
  ) {
    super(AssessmentFileEntity, repository);
  }

  transactional(entityManager: EntityManager): AssessmentFileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AssessmentFileRepository(repository),
    );
  }
}

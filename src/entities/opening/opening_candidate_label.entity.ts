import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Column,
  ManyToMany,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { OpeningCandidateEntity } from './opening_candidate.entity';
import { OpeningPipelineEntity } from './opening_pipeline.entity';

@Entity({ name: 'opening_candidate_labels' })
export class OpeningCandidateLabelEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToMany(() => OpeningCandidateEntity, (candidate) => candidate.labels)
  candidates: OpeningCandidateEntity[];

  @ManyToOne(() => OpeningPipelineEntity, { onDelete: 'CASCADE' })
  pipeline: OpeningPipelineEntity;
}

@Injectable()
export class OpeningCandidateLabelRepository extends TransactionalRepository<
  OpeningCandidateLabelEntity,
  OpeningCandidateLabelRepository
> {
  constructor(
    @InjectRepository(OpeningCandidateLabelEntity)
    repository: Repository<OpeningCandidateLabelEntity>,
  ) {
    super(OpeningCandidateLabelEntity, repository);
  }

  transactional(entityManager: EntityManager): OpeningCandidateLabelRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OpeningCandidateLabelRepository(repository),
    );
  }
}

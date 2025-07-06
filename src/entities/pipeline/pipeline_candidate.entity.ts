import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
  EntityManager,
  // OneToOne,
  OneToMany,
  // JoinColumn,
  Column,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
// import { PipelineEntity } from './pipeline.entity';
import { DeveloperEntity } from '../developer/developer.entity';
import { ClientJobEntity } from '../client/client_job.entity';
import { PipelineCandidateStatusEntity } from './pipeline_candidate-status.entity';
import { PipelineCandidateNoteEntity } from './pipeline_candidate-note.entity';
import { PipelineEntity } from './pipeline.entity';

@Entity({ name: 'pipeline_candidates' })
export class PipelineCandidateEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => PipelineEntity, (pipeline) => pipeline.candidates, {
    onDelete: 'CASCADE',
  })
  pipeline: PipelineEntity;

  @ManyToOne(() => ClientJobEntity, {
    onDelete: 'CASCADE',
  })
  job: ClientJobEntity;

  @ManyToOne(() => DeveloperEntity, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  // @OneToOne(() => PipelineCandidateStatusEntity, {
  //   onDelete: 'SET NULL',
  // })
  // @JoinColumn()
  // status: PipelineCandidateStatusEntity;

  @OneToMany(() => PipelineCandidateStatusEntity, (status) => status.candidate)
  logs: PipelineCandidateStatusEntity[];

  @OneToMany(() => PipelineCandidateNoteEntity, (note) => note.candidate)
  notes: PipelineCandidateNoteEntity[];

  @Column({ nullable: true })
  phonenumber: string;
}

@Injectable()
export class PipelineCandidateRepository extends TransactionalRepository<
  PipelineCandidateEntity,
  PipelineCandidateRepository
> {
  constructor(
    @InjectRepository(PipelineCandidateEntity)
    repository: Repository<PipelineCandidateEntity>,
  ) {
    super(PipelineCandidateEntity, repository);
  }

  transactional(entityManager: EntityManager): PipelineCandidateRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new PipelineCandidateRepository(repository),
    );
  }
}

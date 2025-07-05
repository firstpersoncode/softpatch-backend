import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { PipelineCandidateNoteEntity } from './pipeline_candidate-note.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'pipeline_candidate_note_files' })
export class PipelineCandidateNoteFileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  location: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => PipelineCandidateNoteEntity, (note) => note.files, {
    onDelete: 'CASCADE',
  })
  note: PipelineCandidateNoteEntity;
}

@Injectable()
export class PipelineCandidateNoteFileRepository extends TransactionalRepository<
  PipelineCandidateNoteFileEntity,
  PipelineCandidateNoteFileRepository
> {
  constructor(
    @InjectRepository(PipelineCandidateNoteFileEntity)
    repository: Repository<PipelineCandidateNoteFileEntity>,
  ) {
    super(PipelineCandidateNoteFileEntity, repository);
  }

  transactional(
    entityManager: EntityManager,
  ): PipelineCandidateNoteFileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new PipelineCandidateNoteFileRepository(repository),
    );
  }
}

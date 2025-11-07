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
import { OpeningCandidateNoteEntity } from './opening_candidate_note.entity';

@Entity({ name: 'opening_candidate_note_files' })
export class OpeningCandidateNoteFileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  location: string;

  @ManyToOne(() => OpeningCandidateNoteEntity, { onDelete: 'CASCADE' })
  note: OpeningCandidateNoteEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;
}

@Injectable()
export class OpeningCandidateNoteFileRepository extends TransactionalRepository<
  OpeningCandidateNoteFileEntity,
  OpeningCandidateNoteFileRepository
> {
  constructor(
    @InjectRepository(OpeningCandidateNoteFileEntity)
    repository: Repository<OpeningCandidateNoteFileEntity>,
  ) {
    super(OpeningCandidateNoteFileEntity, repository);
  }

  transactional(
    entityManager: EntityManager,
  ): OpeningCandidateNoteFileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OpeningCandidateNoteFileRepository(repository),
    );
  }
}

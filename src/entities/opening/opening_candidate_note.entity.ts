import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  UpdateDateColumn,
  Column,
  Index,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { OpeningCandidateEntity } from './opening_candidate.entity';
import { UserEntity } from '../user.entity';
import { OpeningCandidateNoteFileEntity } from './opening_candidate_note_file.entity';

@Entity({ name: 'opening_candidate_notes' })
@Index(['candidate', 'type', 'created_at']) // For latest note/log queries
@Index(['candidate']) // For WHERE candidateId = X
export class OpeningCandidateNoteEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 'note' })
  type: string;

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'{}'",
    nullable: false,
  })
  data: any;

  @ManyToOne(() => OpeningCandidateEntity, { onDelete: 'CASCADE' })
  candidate: OpeningCandidateEntity;

  @ManyToOne(() => UserEntity, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  owner: UserEntity;

  @OneToMany(() => OpeningCandidateNoteFileEntity, (file) => file.note)
  files: OpeningCandidateNoteFileEntity[];

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;
}

@Injectable()
export class OpeningCandidateNoteRepository extends TransactionalRepository<
  OpeningCandidateNoteEntity,
  OpeningCandidateNoteRepository
> {
  constructor(
    @InjectRepository(OpeningCandidateNoteEntity)
    repository: Repository<OpeningCandidateNoteEntity>,
  ) {
    super(OpeningCandidateNoteEntity, repository);
  }

  transactional(entityManager: EntityManager): OpeningCandidateNoteRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OpeningCandidateNoteRepository(repository),
    );
  }
}

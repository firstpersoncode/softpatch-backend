import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  CreateDateColumn,
  EntityManager,
  OneToMany,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { PipelineCandidateEntity } from './pipeline_candidate.entity';
import { PipelineCandidateNoteFileEntity } from './pipeline_candidate-note-files.entity';
import { UserEntity } from '../user.entity';
import { AgencyEntity } from '../agency/agency.entity';
import { ClientEntity } from '../client/client.entity';

@Entity({ name: 'pipeline_candidate_notes' })
export class PipelineCandidateNoteEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  message: string;

  @OneToMany(() => PipelineCandidateNoteFileEntity, (file) => file.note)
  files: PipelineCandidateNoteFileEntity[];

  @ManyToOne(() => PipelineCandidateEntity, {
    onDelete: 'CASCADE',
  })
  candidate: PipelineCandidateEntity;

  @ManyToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  owner: UserEntity<AgencyEntity>;

  @ManyToOne(() => AgencyEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  agency: AgencyEntity;

  @ManyToOne(() => ClientEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  client: ClientEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ nullable: true })
  updated_at: Date;
}

@Injectable()
export class PipelineCandidateNoteRepository extends TransactionalRepository<
  PipelineCandidateNoteEntity,
  PipelineCandidateNoteRepository
> {
  constructor(
    @InjectRepository(PipelineCandidateNoteEntity)
    repository: Repository<PipelineCandidateNoteEntity>,
  ) {
    super(PipelineCandidateNoteEntity, repository);
  }

  transactional(entityManager: EntityManager): PipelineCandidateNoteRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new PipelineCandidateNoteRepository(repository),
    );
  }
}

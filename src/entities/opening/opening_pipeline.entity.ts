import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToMany,
  JoinTable,
  ManyToOne,
  OneToMany,
  UpdateDateColumn,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { FrameworkEntity } from '../framework.entity';
import { OpeningEntity } from './opening.entity';
import { OpeningCandidateEntity } from './opening_candidate.entity';

@Entity({ name: 'opening_pipelines' })
export class OpeningPipelineEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ type: 'timestamp with time zone' })
  start_date: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  end_date: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  finished_at: Date;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToMany(() => OpeningCandidateEntity, (candidate) => candidate.pipeline)
  candidates: OpeningCandidateEntity[];

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  custom_frameworks: { name: string }[];

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  optional_frameworks: FrameworkEntity[];

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  optional_custom_frameworks: { name: string }[];

  @ManyToOne(() => OpeningEntity, (opening) => opening.pipelines)
  opening: OpeningEntity;
}

@Injectable()
export class OpeningPipelineRepository extends TransactionalRepository<
  OpeningPipelineEntity,
  OpeningPipelineRepository
> {
  constructor(
    @InjectRepository(OpeningPipelineEntity)
    repository: Repository<OpeningPipelineEntity>,
  ) {
    super(OpeningPipelineEntity, repository);
  }

  transactional(entityManager: EntityManager): OpeningPipelineRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OpeningPipelineRepository(repository),
    );
  }
}

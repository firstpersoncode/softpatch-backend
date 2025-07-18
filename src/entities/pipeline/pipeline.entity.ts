import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  CreateDateColumn,
  EntityManager,
  ManyToMany,
  JoinTable,
  OneToMany,
  // OneToMany,
} from 'typeorm';
import { AgencyEntity } from '../agency/agency.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { ClientJobEntity } from '../client/client_job.entity';
import { PipelineCandidateEntity } from './pipeline_candidate.entity';
import { OrganizationEntity } from '../organization/organization.entity';
// import { PipelineCandidateEntity } from './agency_pipeline-candidate.entity';

@Entity({ name: 'pipelines' })
export class PipelineEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ default: false })
  finished: boolean;

  @Column({ type: 'timestamp with time zone', nullable: true })
  finished_at: Date;

  @Column({ type: 'timestamp with time zone' })
  start_date: Date;

  @Column({ type: 'timestamp with time zone' })
  end_date: Date;

  @ManyToMany(() => ClientJobEntity)
  @JoinTable()
  jobs: ClientJobEntity[];

  @OneToMany(() => PipelineCandidateEntity, (candidate) => candidate.pipeline)
  candidates: PipelineCandidateEntity[];

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => AgencyEntity, (agency) => agency.pipelines, {
    onDelete: 'CASCADE',
  })
  owner: AgencyEntity;

  @ManyToOne(
    () => OrganizationEntity,
    (organization) => organization.pipelines,
    {
      onDelete: 'CASCADE',
    },
  )
  organization: OrganizationEntity;
}

@Injectable()
export class PipelineRepository extends TransactionalRepository<
  PipelineEntity,
  PipelineRepository
> {
  constructor(
    @InjectRepository(PipelineEntity)
    repository: Repository<PipelineEntity>,
  ) {
    super(PipelineEntity, repository);
  }

  transactional(entityManager: EntityManager): PipelineRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new PipelineRepository(repository),
    );
  }
}

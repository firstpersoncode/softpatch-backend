import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToMany,
  JoinTable,
  OneToMany,
  ManyToOne,
  UpdateDateColumn,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { FrameworkEntity } from '../framework.entity';
import { OpeningPipelineEntity } from './opening_pipeline.entity';
import { CompanyEntity } from '../company/company.entity';
import { AgencyLabelEntity } from '../agency/agency_label.entity';
import { AgencyEntity } from '../agency/agency.entity';

@Entity({ name: 'openings' })
export class OpeningEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column({ nullable: false, unique: true })
  slug: string;

  @Column()
  description: string;

  @Column()
  salary_min: number;

  @Column({ nullable: true })
  salary_max: number;

  @Column()
  years_of_experience: number;

  @Column()
  location: string;

  @Column()
  timezone: string;

  @Column()
  work_setup: string;

  @Column()
  job_arrangement: string;

  @Column()
  salary_currency: string;

  @Column()
  salary_frequency: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  frameworks: FrameworkEntity[];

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

  @ManyToMany(() => AgencyLabelEntity)
  @JoinTable()
  labels: AgencyLabelEntity[];

  @OneToMany(() => OpeningPipelineEntity, (pipeline) => pipeline.opening)
  pipelines: OpeningPipelineEntity[];

  @ManyToOne(() => CompanyEntity, {
    onDelete: 'CASCADE',
  })
  company: CompanyEntity;

  @ManyToOne(() => AgencyEntity, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;
}

@Injectable()
export class OpeningRepository extends TransactionalRepository<
  OpeningEntity,
  OpeningRepository
> {
  constructor(
    @InjectRepository(OpeningEntity)
    repository: Repository<OpeningEntity>,
  ) {
    super(OpeningEntity, repository);
  }

  transactional(entityManager: EntityManager): OpeningRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OpeningRepository(repository),
    );
  }
}

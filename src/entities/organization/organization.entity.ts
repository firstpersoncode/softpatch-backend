import {
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  Column,
  ManyToMany,
  JoinTable,
} from 'typeorm';

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { DeveloperEntity } from '../developer/developer.entity';
import { AgencyEntity } from '../agency/agency.entity';
import { PipelineEntity } from '../pipeline/pipeline.entity';
import { OrganizationTestEntity } from './organization_test.entity';

@Entity({ name: 'organizations' })
export class OrganizationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  website: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToMany(() => AgencyEntity, (agency) => agency.organization)
  agencies: AgencyEntity[];

  @ManyToMany(() => DeveloperEntity, (developer) => developer.organizations)
  @JoinTable()
  developers: DeveloperEntity[];

  @OneToOne(() => AgencyEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  founder: AgencyEntity;

  @OneToMany(() => PipelineEntity, (pipeline) => pipeline.organization)
  pipelines: PipelineEntity[];

  @OneToMany(() => OrganizationTestEntity, (test) => test.organization)
  tests: OrganizationTestEntity[];
}

@Injectable()
export class OrganizationRepository extends TransactionalRepository<
  OrganizationEntity,
  OrganizationRepository
> {
  constructor(
    @InjectRepository(OrganizationEntity)
    repository: Repository<OrganizationEntity>,
  ) {
    super(OrganizationEntity, repository);
  }

  transactional(entityManager: EntityManager): OrganizationRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OrganizationRepository(repository),
    );
  }
}

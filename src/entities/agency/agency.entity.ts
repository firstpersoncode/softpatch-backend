import {
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { AgencyProfileEntity } from './agency_profile.entity';
import { AgencyTestEntity } from './agency_test.entity';
import { UserEntity } from '../user.entity';
import { DeveloperEntity } from '../developer/developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { PipelineEntity } from '../pipeline/pipeline.entity';

@Entity({ name: 'agencies' })
export class AgencyEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => AgencyProfileEntity, (profile) => profile.agency, {
    nullable: true,
  })
  @JoinColumn()
  profile: AgencyProfileEntity;

  @OneToMany(() => AgencyTestEntity, (test) => test.agency)
  tests: AgencyTestEntity[];

  @OneToMany(() => DeveloperEntity, (developer) => developer.agency)
  developers: DeveloperEntity[];

  @OneToMany(() => PipelineEntity, (pipeline) => pipeline.agency)
  pipelines: PipelineEntity[];

  @OneToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity<AgencyEntity>;
}

@Injectable()
export class AgencyRepository extends TransactionalRepository<
  AgencyEntity,
  AgencyRepository
> {
  constructor(
    @InjectRepository(AgencyEntity)
    repository: Repository<AgencyEntity>,
  ) {
    super(AgencyEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyRepository(repository),
    );
  }
}

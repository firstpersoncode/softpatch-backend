import {
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { AgencyProfileEntity } from './agency_profile.entity';
import { AgencyJobEntity } from './agency_job.entity';
import { AgencyTestEntity } from './agency_test.entity';
import { AgencyTrainingEntity } from './agency_training.entity';
import { UserEntity } from '../user.entity';
import { DeveloperEntity } from '../developer/developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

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

  @OneToMany(() => AgencyJobEntity, (job) => job.agency)
  jobs: AgencyJobEntity[];

  @OneToMany(() => AgencyTestEntity, (test) => test.agency)
  tests: AgencyTestEntity[];

  @OneToMany(() => AgencyTrainingEntity, (training) => training.agency)
  trainings: AgencyTrainingEntity[];

  @OneToMany(() => DeveloperEntity, (developer) => developer.agency)
  developers: DeveloperEntity[];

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

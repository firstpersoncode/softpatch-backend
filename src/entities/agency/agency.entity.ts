import {
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { AgencyProfileEntity } from './agency_profile.entity';
import { UserEntity } from '../user.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { OrganizationEntity } from '../organization/organization.entity';
import { PipelineEntity } from '../pipeline/pipeline.entity';
import { AgencyRoleEntity } from './agency_role.entity';
import { ScheduleEntity } from '../schedule/schedule.entity';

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

  @ManyToOne(() => OrganizationEntity, (organization) => organization.agencies)
  organization: OrganizationEntity;

  @OneToMany(() => PipelineEntity, (pipeline) => pipeline.owner)
  pipelines: PipelineEntity[];

  @OneToMany(() => AgencyRoleEntity, (role) => role.agency)
  roles: AgencyRoleEntity[];

  @OneToMany(() => ScheduleEntity, (schedule) => schedule.agency)
  schedules: ScheduleEntity[];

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

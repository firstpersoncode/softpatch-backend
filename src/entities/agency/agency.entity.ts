import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  OneToOne,
  Column,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { AgencyLabelEntity } from './agency_label.entity';
import { AgencyMemberEntity } from './agency_member.entity';
import { CompanyEntity } from '../company/company.entity';
import { AgencyProfileEntity } from './agency_profile.entity';

@Entity({ name: 'agencies' })
export class AgencyEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => AgencyProfileEntity, (profile) => profile.agency, {
    nullable: true,
  })
  profile: AgencyProfileEntity;

  @Column({ nullable: true })
  github_org_slug: string;

  @Column({ nullable: true, select: false })
  github_access_token: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToMany(() => AgencyLabelEntity, (label) => label.agency)
  labels: AgencyLabelEntity[];

  @OneToMany(() => AgencyMemberEntity, (member) => member.agency)
  members: AgencyMemberEntity[];

  @OneToMany(() => CompanyEntity, (company) => company.agency)
  companies: CompanyEntity[];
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

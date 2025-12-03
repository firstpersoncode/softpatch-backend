import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinTable,
  ManyToMany,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { AgencyTalentEntity } from './agency_talent.entity';
import { AgencyEntity } from './agency.entity';
import { AgencyLabelEntity } from './agency_label.entity';

@Entity({ name: 'agency_talent_groups' })
export class AgencyTalentGroupEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToMany(() => AgencyTalentEntity, (talent) => talent.group)
  talents: AgencyTalentEntity[];

  @ManyToOne(() => AgencyEntity, { onDelete: 'CASCADE' })
  agency: AgencyEntity;

  @ManyToMany(() => AgencyLabelEntity)
  @JoinTable()
  labels: AgencyLabelEntity[];
}

@Injectable()
export class AgencyTalentGroupRepository extends TransactionalRepository<
  AgencyTalentGroupEntity,
  AgencyTalentGroupRepository
> {
  constructor(
    @InjectRepository(AgencyTalentGroupEntity)
    repository: Repository<AgencyTalentGroupEntity>,
  ) {
    super(AgencyTalentGroupEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyTalentGroupRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyTalentGroupRepository(repository),
    );
  }
}

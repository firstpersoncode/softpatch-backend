import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { TalentEntity } from '../talent/talent.entity';
import { AgencyEntity } from './agency.entity';
import { AgencyTalentGroupEntity } from './agency_talent_group.entity';

@Entity({ name: 'agency_talents' })
export class AgencyTalentEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => TalentEntity, { onDelete: 'CASCADE' })
  talent: TalentEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => AgencyTalentGroupEntity, (group) => group.talents, {
    onDelete: 'CASCADE',
  })
  group: AgencyTalentGroupEntity;

  @ManyToOne(() => AgencyEntity, { onDelete: 'CASCADE' })
  agency: AgencyEntity;
}

@Injectable()
export class AgencyTalentRepository extends TransactionalRepository<
  AgencyTalentEntity,
  AgencyTalentRepository
> {
  constructor(
    @InjectRepository(AgencyTalentEntity)
    repository: Repository<AgencyTalentEntity>,
  ) {
    super(AgencyTalentEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyTalentRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyTalentRepository(repository),
    );
  }
}

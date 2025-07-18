import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Column,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { AgencyEntity } from './agency.entity';

@Entity({ name: 'agency_roles' })
export class AgencyRoleEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  role: 'leader' | 'manager' | 'recruiter' | 'member';

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => AgencyEntity, (agency) => agency.roles, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;
}

@Injectable()
export class AgencyRoleRepository extends TransactionalRepository<
  AgencyRoleEntity,
  AgencyRoleRepository
> {
  constructor(
    @InjectRepository(AgencyRoleEntity)
    repository: Repository<AgencyRoleEntity>,
  ) {
    super(AgencyRoleEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyRoleRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyRoleRepository(repository),
    );
  }
}

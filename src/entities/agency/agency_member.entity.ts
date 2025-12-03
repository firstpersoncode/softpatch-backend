import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { RecruiterEntity } from '../recruiter/recruiter.entity';
import { AgencyEntity } from './agency.entity';

@Entity({ name: 'agency_members' })
export class AgencyMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  role: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @ManyToOne(() => AgencyEntity, (agency) => agency.members, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;

  @ManyToMany(() => RecruiterEntity, (recruiter) => recruiter.agencies, {
    onDelete: 'CASCADE',
  })
  @JoinTable()
  recruiter: RecruiterEntity;
}

@Injectable()
export class AgencyMemberRepository extends TransactionalRepository<
  AgencyMemberEntity,
  AgencyMemberRepository
> {
  constructor(
    @InjectRepository(AgencyMemberEntity)
    repository: Repository<AgencyMemberEntity>,
  ) {
    super(AgencyMemberEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyMemberRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyMemberRepository(repository),
    );
  }
}

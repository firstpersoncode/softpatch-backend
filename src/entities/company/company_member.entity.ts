import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { CompanyEntity } from './company.entity';
import { RecruiterEntity } from '../recruiter/recruiter.entity';

@Entity({ name: 'company_members' })
export class CompanyMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  role: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @ManyToOne(() => CompanyEntity, (company) => company.members, {
    onDelete: 'CASCADE',
  })
  company: CompanyEntity;

  @ManyToOne(() => RecruiterEntity, (recruiter) => recruiter.companies, {
    onDelete: 'CASCADE',
  })
  recruiter: RecruiterEntity;
}

@Injectable()
export class CompanyMemberRepository extends TransactionalRepository<
  CompanyMemberEntity,
  CompanyMemberRepository
> {
  constructor(
    @InjectRepository(CompanyMemberEntity)
    repository: Repository<CompanyMemberEntity>,
  ) {
    super(CompanyMemberEntity, repository);
  }

  transactional(entityManager: EntityManager): CompanyMemberRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new CompanyMemberRepository(repository),
    );
  }
}

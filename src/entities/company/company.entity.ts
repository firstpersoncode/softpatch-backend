import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { AgencyEntity } from '../agency/agency.entity';
import { CompanyProfileEntity } from './company_profile.entity';

@Entity({ name: 'companies' })
export class CompanyEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToOne(() => CompanyProfileEntity, (profile) => profile.company, {
    nullable: true,
  })
  profile: CompanyProfileEntity;

  @ManyToOne(() => AgencyEntity, (agency) => agency.companies, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;
}

@Injectable()
export class CompanyRepository extends TransactionalRepository<
  CompanyEntity,
  CompanyRepository
> {
  constructor(
    @InjectRepository(CompanyEntity)
    repository: Repository<CompanyEntity>,
  ) {
    super(CompanyEntity, repository);
  }

  transactional(entityManager: EntityManager): CompanyRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new CompanyRepository(repository),
    );
  }
}

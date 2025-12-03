import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { CompanyEntity } from './company.entity';

@Entity({ name: 'company_profiles' })
export class CompanyProfileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  website: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  address: string;

  @Column({ nullable: true })
  country: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToOne(() => CompanyEntity, (company) => company.profile, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  company: CompanyEntity;
}

@Injectable()
export class CompanyProfileRepository extends TransactionalRepository<
  CompanyProfileEntity,
  CompanyProfileRepository
> {
  constructor(
    @InjectRepository(CompanyProfileEntity)
    repository: Repository<CompanyProfileEntity>,
  ) {
    super(CompanyProfileEntity, repository);
  }

  transactional(entityManager: EntityManager): CompanyProfileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new CompanyProfileRepository(repository),
    );
  }
}

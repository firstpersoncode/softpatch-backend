import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { AgencyEntity } from './agency.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
@Entity({ name: 'agency_profiles' })
export class AgencyProfileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  contact_name: string;

  @Column({ nullable: true })
  contact_email: string;

  @Column({ nullable: true })
  currency: string;

  @Column({ nullable: true })
  company_name: string;

  @Column({ nullable: true })
  company_email: string;

  @Column({ nullable: true })
  address_1: string;

  @Column({ nullable: true })
  address_2: string;

  @Column({ nullable: true })
  city: string;

  @Column({ nullable: true })
  province: string;

  @Column({ nullable: true })
  country: string;

  @Column({ nullable: true })
  zipcode: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => AgencyEntity, (agency) => agency.profile, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  agency: AgencyEntity;
}

@Injectable()
export class AgencyProfileRepository extends TransactionalRepository<
  AgencyProfileEntity,
  AgencyProfileRepository
> {
  constructor(
    @InjectRepository(AgencyProfileEntity)
    repository: Repository<AgencyProfileEntity>,
  ) {
    super(AgencyProfileEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyProfileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyProfileRepository(repository),
    );
  }
}

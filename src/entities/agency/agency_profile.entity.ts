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
import { AgencyEntity } from './agency.entity';

@Entity({ name: 'agency_profiles' })
export class AgencyProfileEntity {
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

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { AgencyEntity } from './agency.entity';
import { AgencyTestFileEntity } from './agency_test-file.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'agency_tests' })
export class AgencyTestEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: false })
  published: boolean;

  @Column()
  title: string;

  @Column()
  description: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ nullable: true })
  updated_at: Date;

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  urls: {
    label: string;
    url: string;
  }[];

  @ManyToOne(() => AgencyEntity, (agency) => agency.tests, {
    onDelete: 'SET NULL',
  })
  agency: AgencyEntity;

  @OneToMany(() => AgencyTestFileEntity, (file) => file.test)
  files: AgencyTestFileEntity[];
}

@Injectable()
export class AgencyTestRepository extends TransactionalRepository<
  AgencyTestEntity,
  AgencyTestRepository
> {
  constructor(
    @InjectRepository(AgencyTestEntity)
    repository: Repository<AgencyTestEntity>,
  ) {
    super(AgencyTestEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyTestRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyTestRepository(repository),
    );
  }
}

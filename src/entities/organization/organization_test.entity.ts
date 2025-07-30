import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { OrganizationEntity } from '../organization/organization.entity';
import { OrganizationTestFileEntity } from './organization_test-file.entity';

@Entity({ name: 'organization_tests' })
export class OrganizationTestEntity {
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

  @ManyToOne(() => OrganizationEntity, (organization) => organization.tests, {
    onDelete: 'CASCADE',
  })
  organization: OrganizationEntity;

  @OneToMany(() => OrganizationTestFileEntity, (file) => file.test)
  files: OrganizationTestFileEntity[];
}

@Injectable()
export class OrganizationTestRepository extends TransactionalRepository<
  OrganizationTestEntity,
  OrganizationTestRepository
> {
  constructor(
    @InjectRepository(OrganizationTestEntity)
    repository: Repository<OrganizationTestEntity>,
  ) {
    super(OrganizationTestEntity, repository);
  }

  transactional(entityManager: EntityManager): OrganizationTestRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OrganizationTestRepository(repository),
    );
  }
}

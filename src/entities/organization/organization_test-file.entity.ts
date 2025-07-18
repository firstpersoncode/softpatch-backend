import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { OrganizationTestEntity } from './organization_test.entity';

@Entity({ name: 'organization_test_files' })
export class OrganizationTestFileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  location: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => OrganizationTestEntity, (test) => test.files, {
    onDelete: 'CASCADE',
  })
  test: OrganizationTestEntity;
}

@Injectable()
export class OrganizationTestFileRepository extends TransactionalRepository<
  OrganizationTestFileEntity,
  OrganizationTestFileRepository
> {
  constructor(
    @InjectRepository(OrganizationTestFileEntity)
    repository: Repository<OrganizationTestFileEntity>,
  ) {
    super(OrganizationTestFileEntity, repository);
  }

  transactional(entityManager: EntityManager): OrganizationTestFileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new OrganizationTestFileRepository(repository),
    );
  }
}

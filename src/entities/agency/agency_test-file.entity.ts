import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { AgencyTestEntity } from './agency_test.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'agency_test_files' })
export class AgencyTestFileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  location: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => AgencyTestEntity, (test) => test.files, {
    onDelete: 'CASCADE',
  })
  test: AgencyTestEntity;
}

@Injectable()
export class AgencyTestFileRepository extends TransactionalRepository<
  AgencyTestFileEntity,
  AgencyTestFileRepository
> {
  constructor(
    @InjectRepository(AgencyTestFileEntity)
    repository: Repository<AgencyTestFileEntity>,
  ) {
    super(AgencyTestFileEntity, repository);
  }

  transactional(entityManager: EntityManager): AgencyTestFileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AgencyTestFileRepository(repository),
    );
  }
}

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'developer_educations' })
export class DeveloperEducationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  degree: string;

  @Column()
  name: string;

  @Column()
  start_year: string;

  @Column()
  end_year: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => DeveloperEntity, (developer) => developer.educations, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;
}

@Injectable()
export class DeveloperEducationRepository extends TransactionalRepository<
  DeveloperEducationEntity,
  DeveloperEducationRepository
> {
  constructor(
    @InjectRepository(DeveloperEducationEntity)
    repository: Repository<DeveloperEducationEntity>,
  ) {
    super(DeveloperEducationEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperEducationRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperEducationRepository(repository),
    );
  }
}

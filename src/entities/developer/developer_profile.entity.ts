import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'developer_profiles' })
export class DeveloperProfileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  age: number;

  @Column({ type: 'timestamp with time zone', nullable: true })
  dob: Date;

  @Column({ nullable: true })
  country: string;

  @Column({ nullable: true })
  job_title: string;

  @Column({ nullable: true })
  years_of_experience: number;

  @Column({ nullable: true })
  nationality: string;

  @Column({ nullable: true })
  phonenumber: string;

  @Column({ nullable: true })
  linkedin: string;

  @Column({ nullable: true })
  about: string;

  @Column({ default: true })
  draft: boolean;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToOne(() => DeveloperEntity, (developer) => developer.profile, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  developer: DeveloperEntity;
}

@Injectable()
export class DeveloperProfileRepository extends TransactionalRepository<
  DeveloperProfileEntity,
  DeveloperProfileRepository
> {
  constructor(
    @InjectRepository(DeveloperProfileEntity)
    repository: Repository<DeveloperProfileEntity>,
  ) {
    super(DeveloperProfileEntity, repository);
  }

  transactional(entityManager: EntityManager): DeveloperProfileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new DeveloperProfileRepository(repository),
    );
  }
}

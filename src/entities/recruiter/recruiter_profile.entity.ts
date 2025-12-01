import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  CreateDateColumn,
  JoinColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { RecruiterEntity } from './recruiter.entity';

@Entity({ name: 'recruiter_profiles' })
export class RecruiterProfileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  title: string;

  @Column({ nullable: true })
  contact_email: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToOne(() => RecruiterEntity, (recruiter) => recruiter.profile, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  recruiter: RecruiterEntity;
}

@Injectable()
export class RecruiterProfileRepository extends TransactionalRepository<
  RecruiterProfileEntity,
  RecruiterProfileRepository
> {
  constructor(
    @InjectRepository(RecruiterProfileEntity)
    repository: Repository<RecruiterProfileEntity>,
  ) {
    super(RecruiterProfileEntity, repository);
  }

  transactional(entityManager: EntityManager): RecruiterProfileRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new RecruiterProfileRepository(repository),
    );
  }
}

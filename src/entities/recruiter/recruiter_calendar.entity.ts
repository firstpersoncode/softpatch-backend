import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Column,
  UpdateDateColumn,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { RecruiterEntity } from './recruiter.entity';

@Entity({ name: 'recruiter_calendars' })
export class RecruiterCalendarEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  calendarId: string;

  @ManyToOne(() => RecruiterEntity, (recruiter) => recruiter.calendars, {
    onDelete: 'CASCADE',
  })
  recruiter: RecruiterEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;
}

@Injectable()
export class RecruiterCalendarRepository extends TransactionalRepository<
  RecruiterCalendarEntity,
  RecruiterCalendarRepository
> {
  constructor(
    @InjectRepository(RecruiterCalendarEntity)
    repository: Repository<RecruiterCalendarEntity>,
  ) {
    super(RecruiterCalendarEntity, repository);
  }

  transactional(entityManager: EntityManager): RecruiterCalendarRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new RecruiterCalendarRepository(repository),
    );
  }
}

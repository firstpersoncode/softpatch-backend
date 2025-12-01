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

@Entity({ name: 'recruiter_schedules' })
export class RecruiterScheduleEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'timestamp with time zone' })
  start_date: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  end_date: Date;

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  slots: {
    date: Date;
    start_time: string;
    end_time: string;
  }[];

  @ManyToOne(() => RecruiterEntity, { onDelete: 'CASCADE' })
  recruiter: RecruiterEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;
}

@Injectable()
export class RecruiterScheduleRepository extends TransactionalRepository<
  RecruiterScheduleEntity,
  RecruiterScheduleRepository
> {
  constructor(
    @InjectRepository(RecruiterScheduleEntity)
    repository: Repository<RecruiterScheduleEntity>,
  ) {
    super(RecruiterScheduleEntity, repository);
  }

  transactional(entityManager: EntityManager): RecruiterScheduleRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new RecruiterScheduleRepository(repository),
    );
  }
}

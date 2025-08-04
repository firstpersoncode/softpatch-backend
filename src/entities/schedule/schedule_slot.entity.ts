import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  ManyToOne,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { DeveloperEntity } from '../developer/developer.entity';
import { ScheduleEntity } from './schedule.entity';
import { PipelineCandidateStatusEntity } from '../pipeline/pipeline_candidate-status.entity';

@Entity({ name: 'schedule_slots' })
export class ScheduleSlotEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'timestamp with time zone' })
  start_at: Date;

  @Column({ type: 'timestamp with time zone' })
  end_at: Date;

  @ManyToOne(() => ScheduleEntity, (schedule) => schedule.selected_slots, {
    onDelete: 'CASCADE',
  })
  schedule: ScheduleEntity;

  @ManyToOne(() => DeveloperEntity, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;

  @OneToOne(() => PipelineCandidateStatusEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  log: PipelineCandidateStatusEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;
}

@Injectable()
export class ScheduleSlotRepository extends TransactionalRepository<
  ScheduleSlotEntity,
  ScheduleSlotRepository
> {
  constructor(
    @InjectRepository(ScheduleSlotEntity)
    repository: Repository<ScheduleSlotEntity>,
  ) {
    super(ScheduleSlotEntity, repository);
  }

  transactional(entityManager: EntityManager): ScheduleSlotRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new ScheduleSlotRepository(repository),
    );
  }
}

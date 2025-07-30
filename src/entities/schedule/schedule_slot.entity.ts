import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { DeveloperEntity } from '../developer/developer.entity';
import { ScheduleEntity } from './schedule.entity';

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

  @ManyToOne(() => DeveloperEntity, (developer) => developer.schedule_slots, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;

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

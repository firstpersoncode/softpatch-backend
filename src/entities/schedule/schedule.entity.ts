import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { ScheduleSlotEntity } from './schedule_slot.entity';
import { AgencyEntity } from '../agency/agency.entity';
import { ClientEntity } from '../client/client.entity';

@Entity({ name: 'schedules' })
export class ScheduleEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'enum',
    enum: ['agency-screening', 'client-interview', 'test-delivery'],
  })
  type: 'agency-screening' | 'client-interview' | 'test-delivery';

  @Column()
  title: string;

  @Column()
  description: string;

  @Column({ type: 'timestamp with time zone' })
  start_at: Date;

  @Column({ type: 'timestamp with time zone' })
  end_at: Date;

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
  })
  available_slots: {
    start_at: Date;
    end_at: Date;
  }[];

  @OneToMany(() => ScheduleSlotEntity, (slot) => slot.schedule)
  selected_slots: ScheduleSlotEntity[];

  @ManyToOne(() => AgencyEntity, (agency) => agency.schedules, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;

  @ManyToOne(() => ClientEntity, (client) => client.schedules, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  client: ClientEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;
}

@Injectable()
export class ScheduleRepository extends TransactionalRepository<
  ScheduleEntity,
  ScheduleRepository
> {
  constructor(
    @InjectRepository(ScheduleEntity)
    repository: Repository<ScheduleEntity>,
  ) {
    super(ScheduleEntity, repository);
  }

  transactional(entityManager: EntityManager): ScheduleRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new ScheduleRepository(repository),
    );
  }
}

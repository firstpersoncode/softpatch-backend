import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  ManyToMany,
  JoinTable,
  CreateDateColumn,
} from 'typeorm';
import { AgencyEntity } from './agency.entity';
import { AgencyTestEntity } from './agency_test.entity';
import { AgencyTrainingEntity } from './agency_training.entity';
import { FrameworkEntity } from '../framework.entity';

@Entity({ name: 'agency_developers' })
export class AgencyDeveloperEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  salary: string;

  @Column()
  employment_status: string;

  @Column()
  work_setup: string;

  @Column()
  work_hours: string;

  @Column()
  start_date: Date;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => AgencyEntity, (agency) => agency.developers, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;

  @ManyToMany(() => AgencyTestEntity)
  @JoinTable()
  tests: AgencyTestEntity[];

  @ManyToMany(() => AgencyTrainingEntity)
  @JoinTable()
  trainings: AgencyTrainingEntity[];

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  frameworks: FrameworkEntity[];
}

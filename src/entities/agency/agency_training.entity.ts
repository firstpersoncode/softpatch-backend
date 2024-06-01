import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { AgencyEntity } from './agency.entity';
import { CategoryEntity } from '../category.entity';

@Entity({ name: 'agency_trainings' })
export class AgencyTrainingEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  link: string;

  @Column()
  duration: string;

  @Column()
  status: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => CategoryEntity)
  category: CategoryEntity;

  @ManyToOne(() => AgencyEntity, (agency) => agency.trainings, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;
}

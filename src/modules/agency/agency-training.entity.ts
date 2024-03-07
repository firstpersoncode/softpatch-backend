import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { AgencyEntity } from './agency.entity';

@Entity({ name: 'agency_trainings' })
export class AgencyTrainingEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  training_title: string;

  @Column()
  category: string;

  @Column()
  training_link: string;

  @Column()
  assigned_developer: string;

  @Column()
  status: string;

  @ManyToOne(() => AgencyEntity, (agency) => agency.developers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  agency: AgencyEntity;
}

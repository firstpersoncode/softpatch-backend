import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { AgencyEntity } from './agency.entity';

@Entity({ name: 'agency_jobs' })
export class AgencyJobEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  job_title: string;

  @Column()
  job_description: string;

  @Column()
  salary_range: string;

  @Column()
  years_experience: number;

  @Column()
  status: string;

  @ManyToOne(() => AgencyEntity, (agency) => agency.developers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  agency: AgencyEntity;
}

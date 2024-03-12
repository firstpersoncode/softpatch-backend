import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  OneToOne,
  Column,
} from 'typeorm';
import { AgencyEntity } from './agency.entity';
import { FileEntity } from './file.entity';

@Entity({ name: 'agency_jobs' })
export class AgencyJobEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  description: string;

  @Column()
  salary_range: string;

  @Column()
  years_of_experience: number;

  @Column()
  status: string;

  @OneToOne(() => FileEntity)
  file: FileEntity;

  @ManyToOne(() => AgencyEntity, (agency) => agency.jobs, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;
}

import { Entity, PrimaryGeneratedColumn, ManyToOne, OneToOne } from 'typeorm';
import { AgencyEntity } from './agency.entity';
import { JobEntity } from './job.entity';

@Entity({ name: 'agency_jobs' })
export class AgencyJobEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => AgencyEntity, (agency) => agency.jobs, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;

  @OneToOne(() => JobEntity, {
    onDelete: 'CASCADE',
  })
  job: JobEntity;
}

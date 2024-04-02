import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { AgencyProfileEntity } from './agency_profile.entity';
import { AgencyDeveloperEntity } from './agency_developer.entity';
import { AgencyJobEntity } from './agency_job.entity';
import { AgencyTestEntity } from './agency_test.entity';
import { AgencyTrainingEntity } from './agency_training.entity';

@Entity({ name: 'agencies' })
export class AgencyEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  username: string;

  @Column()
  password: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  registered_at: Date;

  @OneToOne(() => AgencyProfileEntity, (profile) => profile.agency)
  @JoinColumn()
  profile: AgencyProfileEntity;

  @OneToMany(() => AgencyDeveloperEntity, (developer) => developer.agency)
  developers: AgencyDeveloperEntity[];

  @OneToMany(() => AgencyJobEntity, (job) => job.agency)
  jobs: AgencyJobEntity[];

  @OneToMany(() => AgencyTestEntity, (test) => test.agency)
  tests: AgencyTestEntity[];

  @OneToMany(() => AgencyTrainingEntity, (training) => training.agency)
  trainings: AgencyTrainingEntity[];
}

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  OneToMany,
  JoinColumn,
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

  @OneToOne(() => AgencyProfileEntity, (profile) => profile.agency, {
    cascade: true,
  })
  @JoinColumn()
  profile: AgencyProfileEntity;

  @OneToMany(() => AgencyDeveloperEntity, (developer) => developer.agency, {
    cascade: true,
  })
  developers: AgencyDeveloperEntity[];

  @OneToMany(() => AgencyJobEntity, (job) => job.agency, {
    cascade: true,
  })
  jobs: AgencyJobEntity[];

  @OneToMany(() => AgencyTestEntity, (test) => test.agency, {
    cascade: true,
  })
  tests: AgencyTestEntity[];

  @OneToMany(() => AgencyTrainingEntity, (training) => training.agency, {
    cascade: true,
  })
  trainings: AgencyTrainingEntity[];
}

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { UserEntity } from '../user/user.entity';
import { AgencyDeveloperEntity } from 'src/modules/agency/agency-developer.entity';
import { AgencyJobEntity } from 'src/modules/agency/agency-job.entity';
import { AgencyTestEntity } from './agency-test.entity';
import { AgencyTrainingEntity } from './agency-training.entity';

@Entity({ name: 'agencies' })
export class AgencyEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name_of_person: string;

  @Column()
  agency_currency: string;

  @Column()
  email_address: string;

  @Column()
  country: string;

  @OneToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity;

  @OneToMany(() => AgencyDeveloperEntity, (developer) => developer.agency)
  @JoinColumn()
  developers: AgencyDeveloperEntity[];

  @OneToMany(() => AgencyJobEntity, (job) => job.agency)
  @JoinColumn()
  jobs: AgencyJobEntity[];

  @OneToMany(() => AgencyTestEntity, (test) => test.agency)
  @JoinColumn()
  tests: AgencyTestEntity[];

  @OneToMany(() => AgencyTrainingEntity, (training) => training.agency)
  @JoinColumn()
  trainings: AgencyTrainingEntity[];
}
